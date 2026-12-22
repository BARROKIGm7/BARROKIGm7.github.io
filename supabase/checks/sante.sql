-- =====================================================================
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
--  Attendu : les migrations 0001 à 0011. Fichier écrit par generer_sante.py : ne pas le modifier à la main.
-- =====================================================================
with attendu (type, objet, etat) as (values
  ('bucket', 'avatars', 'privé, 262144 octets, image/webp,image/jpeg'),
  ('bucket', 'sources', 'privé, sans octets, tous types'),
  ('colonne', 'activity_log.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'activity_log.detail', 'text'),
  ('colonne', 'activity_log.event', 'text obligatoire'),
  ('colonne', 'activity_log.id', 'bigint obligatoire'),
  ('colonne', 'activity_log.user_id', 'uuid'),
  ('colonne', 'concepts.description', 'text'),
  ('colonne', 'concepts.id', 'text obligatoire'),
  ('colonne', 'concepts.label', 'text obligatoire'),
  ('colonne', 'echos.actif', 'boolean obligatoire'),
  ('colonne', 'echos.couche', 'smallint'),
  ('colonne', 'echos.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'echos.fragment_id', 'text'),
  ('colonne', 'echos.id', 'bigint obligatoire'),
  ('colonne', 'echos.livre', 'text'),
  ('colonne', 'echos.mention', 'text'),
  ('colonne', 'echos.page', 'integer'),
  ('colonne', 'echos.partie', 'text obligatoire'),
  ('colonne', 'echos.public', 'boolean obligatoire'),
  ('colonne', 'echos.statut', 'text obligatoire'),
  ('colonne', 'echos.texte', 'text obligatoire'),
  ('colonne', 'echos.texte_origine', 'text'),
  ('colonne', 'enigme_attempts.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'enigme_attempts.enigme_id', 'text obligatoire'),
  ('colonne', 'enigme_attempts.id', 'bigint obligatoire'),
  ('colonne', 'enigme_attempts.success', 'boolean obligatoire'),
  ('colonne', 'enigme_attempts.user_id', 'uuid obligatoire'),
  ('colonne', 'enigme_secrets.answer_hashes', 'text[] obligatoire'),
  ('colonne', 'enigme_secrets.enigme_id', 'text obligatoire'),
  ('colonne', 'enigme_secrets.salt', 'text obligatoire'),
  ('colonne', 'enigmes.answer_kind', 'text obligatoire'),
  ('colonne', 'enigmes.choices', 'jsonb'),
  ('colonne', 'enigmes.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'enigmes.hints', 'jsonb obligatoire'),
  ('colonne', 'enigmes.id', 'text obligatoire'),
  ('colonne', 'enigmes.level_min', 'integer obligatoire'),
  ('colonne', 'enigmes.pill_min', 'text obligatoire'),
  ('colonne', 'enigmes.published', 'boolean obligatoire'),
  ('colonne', 'enigmes.requires', 'text[] obligatoire'),
  ('colonne', 'enigmes.source_id', 'text'),
  ('colonne', 'enigmes.statement', 'text obligatoire'),
  ('colonne', 'enigmes.tested_at', 'date'),
  ('colonne', 'enigmes.title', 'text obligatoire'),
  ('colonne', 'enigmes.validates_section', 'text'),
  ('colonne', 'enigmes.world', 'text obligatoire'),
  ('colonne', 'enigmes.xp', 'integer obligatoire'),
  ('colonne', 'fragment_layers.body', 'text'),
  ('colonne', 'fragment_layers.fragment_id', 'text obligatoire'),
  ('colonne', 'fragment_layers.level_min', 'integer obligatoire'),
  ('colonne', 'fragment_layers.n', 'smallint obligatoire'),
  ('colonne', 'fragment_layers.pill_min', 'text obligatoire'),
  ('colonne', 'fragment_layers.quote', 'text'),
  ('colonne', 'fragment_layers.quote_page', 'integer'),
  ('colonne', 'fragment_layers.refs', 'jsonb obligatoire'),
  ('colonne', 'fragment_layers.reveal', 'text obligatoire'),
  ('colonne', 'fragment_layers.unlock_after_days', 'integer obligatoire'),
  ('colonne', 'fragment_layers.verdict', 'text'),
  ('colonne', 'fragments.concepts', 'text[] obligatoire'),
  ('colonne', 'fragments.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'fragments.id', 'text obligatoire'),
  ('colonne', 'fragments.lens', 'text'),
  ('colonne', 'fragments.position', 'integer obligatoire'),
  ('colonne', 'fragments.published', 'boolean obligatoire'),
  ('colonne', 'fragments.source_id', 'text obligatoire'),
  ('colonne', 'fragments.title', 'text obligatoire'),
  ('colonne', 'fragments.updated_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'levels.level', 'integer obligatoire'),
  ('colonne', 'levels.title', 'text obligatoire'),
  ('colonne', 'levels.unlocks', 'text'),
  ('colonne', 'levels.xp_min', 'integer obligatoire'),
  ('colonne', 'pirate_profiles.avatar', 'text obligatoire'),
  ('colonne', 'pirate_profiles.id', 'text obligatoire'),
  ('colonne', 'pirate_profiles.level_min', 'integer obligatoire'),
  ('colonne', 'pirate_profiles.name', 'text obligatoire'),
  ('colonne', 'pirate_profiles.position', 'integer obligatoire'),
  ('colonne', 'pirate_profiles.tagline', 'text obligatoire'),
  ('colonne', 'platform_interests.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'platform_interests.platform', 'text obligatoire'),
  ('colonne', 'platform_interests.user_id', 'uuid obligatoire'),
  ('colonne', 'profiles.about', 'text obligatoire'),
  ('colonne', 'profiles.adult_confirmed_at', 'timestamp with time zone'),
  ('colonne', 'profiles.bio', 'text obligatoire'),
  ('colonne', 'profiles.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'profiles.id', 'uuid obligatoire'),
  ('colonne', 'profiles.last_seen_at', 'timestamp with time zone'),
  ('colonne', 'profiles.level', 'integer obligatoire'),
  ('colonne', 'profiles.listed', 'boolean obligatoire'),
  ('colonne', 'profiles.pill', 'text obligatoire'),
  ('colonne', 'profiles.pill_chosen_at', 'timestamp with time zone'),
  ('colonne', 'profiles.pirate_profile', 'text'),
  ('colonne', 'profiles.policy_accepted_at', 'timestamp with time zone'),
  ('colonne', 'profiles.policy_version', 'text'),
  ('colonne', 'profiles.privileges', 'text[] obligatoire'),
  ('colonne', 'profiles.role', 'text obligatoire'),
  ('colonne', 'profiles.status', 'text obligatoire'),
  ('colonne', 'profiles.username', 'text obligatoire'),
  ('colonne', 'profiles.username_changed_at', 'timestamp with time zone'),
  ('colonne', 'profiles.xp', 'integer obligatoire'),
  ('colonne', 'progress.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'progress.item_id', 'text obligatoire'),
  ('colonne', 'progress.item_type', 'text obligatoire'),
  ('colonne', 'progress.user_id', 'uuid obligatoire'),
  ('colonne', 'sources.author', 'text'),
  ('colonne', 'sources.created_at', 'timestamp with time zone obligatoire'),
  ('colonne', 'sources.id', 'text obligatoire'),
  ('colonne', 'sources.kind', 'text obligatoire'),
  ('colonne', 'sources.legal_source_url', 'text'),
  ('colonne', 'sources.nature', 'text obligatoire'),
  ('colonne', 'sources.notes', 'text'),
  ('colonne', 'sources.rights', 'text obligatoire'),
  ('colonne', 'sources.storage_path', 'text'),
  ('colonne', 'sources.title', 'text obligatoire'),
  ('colonne', 'sources.world', 'text obligatoire'),
  ('colonne', 'sources.year', 'integer'),
  ('colonne', 'username_holds.held_until', 'timestamp with time zone obligatoire'),
  ('colonne', 'username_holds.user_id', 'uuid obligatoire'),
  ('colonne', 'username_holds.username', 'text obligatoire'),
  ('droits', 'activity_feed pour anon', 'aucun'),
  ('droits', 'activity_feed pour authenticated', 'SELECT'),
  ('droits', 'activity_log pour anon', 'aucun'),
  ('droits', 'activity_log pour authenticated', 'SELECT'),
  ('droits', 'concepts pour anon', 'aucun'),
  ('droits', 'concepts pour authenticated', 'DELETE, INSERT, SELECT, UPDATE'),
  ('droits', 'echos pour anon', 'aucun'),
  ('droits', 'echos pour authenticated', 'DELETE, INSERT, SELECT, UPDATE'),
  ('droits', 'enigme_attempts pour anon', 'aucun'),
  ('droits', 'enigme_attempts pour authenticated', 'SELECT'),
  ('droits', 'enigme_secrets pour anon', 'aucun'),
  ('droits', 'enigme_secrets pour authenticated', 'aucun'),
  ('droits', 'enigmes pour anon', 'aucun'),
  ('droits', 'enigmes pour authenticated', 'DELETE, INSERT, SELECT, UPDATE'),
  ('droits', 'fragment_layers pour anon', 'aucun'),
  ('droits', 'fragment_layers pour authenticated', 'DELETE, INSERT, SELECT, UPDATE'),
  ('droits', 'fragments pour anon', 'aucun'),
  ('droits', 'fragments pour authenticated', 'DELETE, INSERT, SELECT, UPDATE'),
  ('droits', 'levels pour anon', 'aucun'),
  ('droits', 'levels pour authenticated', 'DELETE, INSERT, SELECT, UPDATE'),
  ('droits', 'pirate_profiles pour anon', 'aucun'),
  ('droits', 'pirate_profiles pour authenticated', 'SELECT'),
  ('droits', 'platform_interests pour anon', 'aucun'),
  ('droits', 'platform_interests pour authenticated', 'SELECT'),
  ('droits', 'profiles pour anon', 'aucun'),
  ('droits', 'profiles pour authenticated', 'SELECT ; colonnes modifiables : username'),
  ('droits', 'progress pour anon', 'aucun'),
  ('droits', 'progress pour authenticated', 'SELECT'),
  ('droits', 'sources pour anon', 'aucun'),
  ('droits', 'sources pour authenticated', 'DELETE, INSERT, SELECT, UPDATE'),
  ('droits', 'username_holds pour anon', 'aucun'),
  ('droits', 'username_holds pour authenticated', 'aucun'),
  ('déclencheur', 'activity_log : activity_log_retention', '_purge_old_logs'),
  ('déclencheur', 'auth.users : on_auth_user_created', 'handle_new_user'),
  ('déclencheur', 'echos : echos_check', '_check_echo'),
  ('déclencheur', 'fragment_layers : fragment_layers_rule_check', '_check_layer_change'),
  ('déclencheur', 'fragments : fragments_publish_check', '_check_fragment_publish'),
  ('déclencheur', 'profiles : check_username_change', '_check_username_change'),
  ('fonction', '_award_xp(uuid, integer, text)', 'definer, search_path=public, visiteur non, membre non, code 8fa03a9270'),
  ('fonction', '_check_echo()', 'definer, search_path=public, visiteur non, membre non, code e6c8b3f879'),
  ('fonction', '_check_fragment_publish()', 'definer, search_path=public, visiteur non, membre non, code 4cb48ca3ce'),
  ('fonction', '_check_layer_change()', 'definer, search_path=public, visiteur non, membre non, code bf1f6fdae0'),
  ('fonction', '_check_username_change()', 'definer, search_path=public, visiteur non, membre non, code 0a8ea06d60'),
  ('fonction', '_echo_leaks_answer(text)', 'definer, search_path=public, visiteur non, membre non, code d93e37dac0'),
  ('fonction', '_fragment_rule_ok(text)', 'definer, search_path=public, visiteur non, membre non, code 36b85d2292'),
  ('fonction', '_is_plain_text(text, boolean)', 'invoker, search_path=public, visiteur non, membre oui, code e7738a1586'),
  ('fonction', '_is_reserved_username(text)', 'invoker, search_path=public, visiteur non, membre non, code 690673398a'),
  ('fonction', '_is_verified(uuid)', 'definer, search_path=public, visiteur non, membre non, code 165a3d4560'),
  ('fonction', '_log(uuid, text, text)', 'definer, search_path=public, visiteur non, membre non, code 2de159ac65'),
  ('fonction', '_normalize_answer(text)', 'invoker, search_path=public, visiteur non, membre non, code aba33a9970'),
  ('fonction', '_platforms()', 'invoker, search_path=public, visiteur non, membre non, code e6c92f4608'),
  ('fonction', '_policy_version()', 'invoker, search_path=public, visiteur non, membre non, code 5da226ca9f'),
  ('fonction', '_purge_old_logs()', 'definer, search_path=public, visiteur non, membre non, code b057f32eba'),
  ('fonction', '_require_admin()', 'definer, search_path=public, visiteur non, membre non, code 803f8e544c'),
  ('fonction', '_tools()', 'invoker, search_path=public, visiteur non, membre non, code 0eef0dd1c4'),
  ('fonction', '_username_held(text, uuid)', 'definer, search_path=public, visiteur non, membre non, code baf480f8b8'),
  ('fonction', 'accept_policy(text)', 'definer, search_path=public, visiteur non, membre oui, code 5dd35a94fe'),
  ('fonction', 'admin_enigme_status()', 'definer, search_path=public, visiteur non, membre oui, code 881d9e89c4'),
  ('fonction', 'admin_list_users()', 'definer, search_path=public, visiteur non, membre oui, code 04ac3673f3'),
  ('fonction', 'admin_platform_totals()', 'definer, search_path=public, visiteur non, membre oui, code 6ed9390707'),
  ('fonction', 'admin_set_enigme_answers(text, text[])', 'definer, search_path=public, visiteur non, membre oui, code 0c451b2083'),
  ('fonction', 'admin_update_user(uuid, integer, text, text[], text, text)', 'definer, search_path=public, visiteur non, membre oui, code e6f3940bf1'),
  ('fonction', 'can_see_avatar(text)', 'definer, search_path=public, visiteur non, membre oui, code eb3ff7bacc'),
  ('fonction', 'can_see_layer(text, integer, integer)', 'definer, search_path=public, visiteur non, membre oui, code afe6b12af9'),
  ('fonction', 'choose_pill(text)', 'definer, search_path=public, visiteur non, membre oui, code 5b29ff6ac9'),
  ('fonction', 'choose_pirate_profile(text)', 'definer, search_path=public, visiteur non, membre oui, code 3f2a92435c'),
  ('fonction', 'confirm_adult()', 'definer, search_path=public, visiteur non, membre oui, code 90cce6a38f'),
  ('fonction', 'echos_flottants(integer)', 'definer, search_path=public, visiteur oui, membre oui, code 717ebd365c'),
  ('fonction', 'handle_new_user()', 'definer, search_path=public, visiteur non, membre non, code 6d7d839ef3'),
  ('fonction', 'is_active_user()', 'definer, search_path=public, visiteur non, membre oui, code b3be8ab39d'),
  ('fonction', 'is_admin()', 'definer, search_path=public, visiteur non, membre oui, code 207a2871e5'),
  ('fonction', 'is_my_avatar(text)', 'invoker, search_path=public, visiteur non, membre oui, code 97f4efeddd'),
  ('fonction', 'log_event(text, text)', 'definer, search_path=public, visiteur non, membre oui, code ead3564446'),
  ('fonction', 'mark_fragment_read(text)', 'definer, search_path=public, visiteur non, membre oui, code 753389fbf1'),
  ('fonction', 'me()', 'definer, search_path=public, visiteur non, membre oui, code ff4bc93caf'),
  ('fonction', 'my_account_age_days()', 'definer, search_path=public, visiteur non, membre oui, code 7274aeadc7'),
  ('fonction', 'my_level()', 'definer, search_path=public, visiteur non, membre oui, code 94d3e095c0'),
  ('fonction', 'my_pill()', 'definer, search_path=public, visiteur non, membre oui, code 4a95d231c0'),
  ('fonction', 'save_my_profile(text, text, text, text, boolean)', 'definer, search_path=public, visiteur non, membre oui, code a7085ee488'),
  ('fonction', 'save_platforms(text[])', 'definer, search_path=public, visiteur non, membre oui, code 8fb5de534f'),
  ('fonction', 'submit_answer(text, text)', 'definer, search_path=public, visiteur non, membre oui, code f87ef84d5a'),
  ('fonction', 'username_available(text)', 'definer, search_path=public, visiteur oui, membre oui, code 51a7dbf78d'),
  ('règle', 'public.activity_log : activity_select', 'SELECT pour authenticated, condition e8c319e7c3'),
  ('règle', 'public.concepts : concepts_admin', 'ALL pour authenticated, condition a98988f2d8'),
  ('règle', 'public.concepts : concepts_select', 'SELECT pour authenticated, condition 0046a6dae2'),
  ('règle', 'public.echos : echos_admin', 'ALL pour authenticated, condition a98988f2d8'),
  ('règle', 'public.enigme_attempts : attempts_select', 'SELECT pour authenticated, condition bdc4801479'),
  ('règle', 'public.enigmes : enigmes_admin', 'ALL pour authenticated, condition a98988f2d8'),
  ('règle', 'public.enigmes : enigmes_select', 'SELECT pour authenticated, condition 67237897e6'),
  ('règle', 'public.fragment_layers : layers_admin', 'ALL pour authenticated, condition a98988f2d8'),
  ('règle', 'public.fragment_layers : layers_select', 'SELECT pour authenticated, condition 4ed6de5090'),
  ('règle', 'public.fragments : fragments_admin', 'ALL pour authenticated, condition a98988f2d8'),
  ('règle', 'public.fragments : fragments_select', 'SELECT pour authenticated, condition 48428c899d'),
  ('règle', 'public.levels : levels_admin', 'ALL pour authenticated, condition a98988f2d8'),
  ('règle', 'public.levels : levels_select', 'SELECT pour authenticated, condition f69de1db9b'),
  ('règle', 'public.pirate_profiles : pirate_profiles_select', 'SELECT pour authenticated, condition 4f97f164fb'),
  ('règle', 'public.platform_interests : platform_interests_select_own', 'SELECT pour authenticated, condition ee6d946f82'),
  ('règle', 'public.profiles : profiles_select', 'SELECT pour authenticated, condition b1c72a20b4'),
  ('règle', 'public.profiles : profiles_update_own', 'UPDATE pour authenticated, condition b523f9fc65'),
  ('règle', 'public.progress : progress_select', 'SELECT pour authenticated, condition bdc4801479'),
  ('règle', 'public.sources : sources_admin', 'ALL pour authenticated, condition a98988f2d8'),
  ('règle', 'public.sources : sources_select', 'SELECT pour authenticated, condition 0046a6dae2'),
  ('règle', 'storage.objects : wappity avatars delete', 'DELETE pour authenticated, condition 08a1bb0410'),
  ('règle', 'storage.objects : wappity avatars insert', 'INSERT pour authenticated, condition 86fdde44c7'),
  ('règle', 'storage.objects : wappity avatars select', 'SELECT pour authenticated, condition b503f8aa9d'),
  ('règle', 'storage.objects : wappity avatars update', 'UPDATE pour authenticated, condition 655d80fe6f'),
  ('règle', 'storage.objects : wappity sources admin', 'ALL pour authenticated, condition 8bb1d9f7dd'),
  ('table', 'activity_feed', 'vue security_invoker=on'),
  ('table', 'activity_log', 'RLS activée'),
  ('table', 'concepts', 'RLS activée'),
  ('table', 'echos', 'RLS activée'),
  ('table', 'enigme_attempts', 'RLS activée'),
  ('table', 'enigme_secrets', 'RLS activée'),
  ('table', 'enigmes', 'RLS activée'),
  ('table', 'fragment_layers', 'RLS activée'),
  ('table', 'fragments', 'RLS activée'),
  ('table', 'levels', 'RLS activée'),
  ('table', 'pirate_profiles', 'RLS activée'),
  ('table', 'platform_interests', 'RLS activée'),
  ('table', 'profiles', 'RLS activée'),
  ('table', 'progress', 'RLS activée'),
  ('table', 'sources', 'RLS activée'),
  ('table', 'storage.objects', 'RLS activée'),
  ('table', 'username_holds', 'RLS activée'),
  ('temps réel', 'activity_log', 'publiée')
),
reel as (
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
