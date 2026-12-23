#!/usr/bin/env python3
"""Écrit supabase/checks/sante.sql à partir d'une base LOCALE où toutes les migrations sont passées.

    python3 supabase/checks/generer_sante.py "dbname=wappity_test"

À refaire après chaque nouvelle migration (voir supabase/tests/README.md). Ne touche jamais Supabase.
"""
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent

# Le contenu est comparé sans espaces, parenthèses ni « public. » : Postgres les réécrit selon sa version.
INVENTORY = r"""
  select 'table' as type, c.relname::text as objet,
         case when c.relkind = 'v' then 'vue ' || coalesce(array_to_string(c.reloptions, ','), '')
              else 'RLS ' || case when c.relrowsecurity then 'activée' else 'COUPÉE' end end as etat
    from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'p', 'm')
  union all
  select 'colonne', c.relname || '.' || a.attname,
         format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' obligatoire' else '' end
    from pg_attribute a join pg_class c on c.oid = a.attrelid
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and a.attnum > 0 and not a.attisdropped
  union all
  select 'droits', c.relname || ' pour ' || r.role,
         coalesce((select string_agg(p.nom, ', ' order by p.nom)
                     from unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) p(nom)
                    where has_table_privilege(r.role, c.oid, p.nom)), 'aucun')
         || coalesce((select ' ; colonnes modifiables : ' || string_agg(a.attname, ', ' order by a.attname)
                        from pg_attribute a
                       where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
                         and not has_table_privilege(r.role, c.oid, 'UPDATE')
                         and has_column_privilege(r.role, c.oid, a.attnum, 'UPDATE')), '')
         || coalesce((select ' ; colonnes lisibles : ' || string_agg(a.attname, ', ' order by a.attname)
                        from pg_attribute a
                       where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
                         and not has_table_privilege(r.role, c.oid, 'SELECT')
                         and has_column_privilege(r.role, c.oid, a.attnum, 'SELECT')), '')
    from pg_class c cross join (values ('anon'), ('authenticated')) r(role)
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'p', 'm')
  union all
  select 'fonction', p.proname || '(' || oidvectortypes(p.proargtypes) || ')',
         case when p.prosecdef then 'definer' else 'invoker' end
         || ', ' || coalesce(array_to_string(p.proconfig, ','), 'search_path LIBRE')
         || ', visiteur ' || case when has_function_privilege('anon', p.oid, 'execute') then 'oui' else 'non' end
         || ', membre ' || case when has_function_privilege('authenticated', p.oid, 'execute') then 'oui' else 'non' end
         || ', code ' || left(md5(regexp_replace(p.prosrc, '\s', '', 'g')), 10)
    from pg_proc p where p.pronamespace = 'public'::regnamespace
  union all
  select 'règle', p.schemaname || '.' || p.tablename || ' : ' || p.policyname,
         p.cmd || ' pour ' || array_to_string(p.roles, ',') || ', condition '
         || left(md5(regexp_replace(replace(coalesce(p.qual, '-') || '|' || coalesce(p.with_check, '-'), 'public.', ''),
                                    '[\s()]', '', 'g')), 10)
    from pg_policies p
   where p.schemaname = 'public' or (p.schemaname = 'storage' and p.tablename in ('objects', 'buckets'))
  union all
  select 'bucket', b.id,
         case when b.public then 'PUBLIC' else 'privé' end || ', ' || coalesce(b.file_size_limit::text, 'sans') || ' octets, '
         || coalesce(array_to_string(b.allowed_mime_types, ','), 'tous types')
    from storage.buckets b
  union all
  select 'déclencheur', t.tgrelid::regclass::text || ' : ' || t.tgname, t.tgfoid::regproc::text
         || case when t.tgenabled = 'D' then ' COUPÉ' else '' end
    from pg_trigger t join pg_class c on c.oid = t.tgrelid
   where not t.tgisinternal and t.tgfoid in (select oid from pg_proc where pronamespace = 'public'::regnamespace)
  union all
  select 'table', 'storage.objects', 'RLS ' || case when c.relrowsecurity then 'activée' else 'COUPÉE' end
    from pg_class c where c.oid = 'storage.objects'::regclass
  union all
  select 'temps réel', p.tablename::text, 'publiée'
    from pg_publication_tables p where p.pubname = 'supabase_realtime' and p.schemaname = 'public'
""".strip("\n")

HEADER = """-- =====================================================================
--  WAPPπY (wappity) — la base est-elle comme prévu ?  LECTURE SEULE
--  Où l'exécuter : Supabase → SQL Editor. Un seul SELECT : rien n'est créé, modifié ni effacé,
--  et aucune donnée de membre n'est lue (seulement la structure : tables, colonnes, droits, fonctions).
--
--  Résultat : une ligne par élément, OK ou MANQUE, les MANQUE en premier.
--    MANQUE + « absent »      : une migration n'est pas passée.
--    MANQUE + « différent »   : l'élément existe, mais pas dans sa dernière version.
--    MANQUE + « pas prévu »   : un élément que le projet ne connaît pas, à regarder.
--  Ne corrige rien à la main et ne relance pas une ancienne migration : montre d'abord les MANQUE.
--
--  Attendu : les migrations {first} à {last}. Fichier écrit par generer_sante.py : ne pas le modifier à la main.
-- =====================================================================
"""

QUERY = """with attendu (type, objet, etat) as (values
{values}
),
reel as (
{inventory}
)
select case when a.etat = r.etat then 'OK' else 'MANQUE' end as resultat,
       coalesce(a.type, r.type) as type,
       coalesce(a.objet, r.objet) as objet,
       case when a.etat = r.etat then a.etat
            when r.objet is null then 'absent — attendu : ' || a.etat
            when a.objet is null then 'pas prévu — trouvé : ' || r.etat
            else 'différent — attendu : ' || a.etat || ' — trouvé : ' || r.etat end as detail
  from attendu a full join reel r on r.type = a.type and r.objet = a.objet
 order by a.etat is not distinct from r.etat, 2, 3;
"""


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    values = subprocess.run(
        ["psql", sys.argv[1], "-XAtq", "-v", "ON_ERROR_STOP=1", "-c",
         f"select format('  (%L, %L, %L)', type, objet, etat) from ({INVENTORY}) i order by type, objet"],
        check=True, capture_output=True, text=True).stdout.rstrip("\n").split("\n")
    numbers = sorted(p.name[:4] for p in (HERE.parent / "migrations").glob("*.sql"))
    (HERE / "sante.sql").write_text(
        HEADER.format(first=numbers[0], last=numbers[-1])
        + QUERY.format(values=",\n".join(values), inventory=INVENTORY))
    print(f"{len(values)} éléments écrits dans sante.sql")


if __name__ == "__main__":
    main()
