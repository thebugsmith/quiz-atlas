-- The database API is service-role only.
--
-- Every personalized function in this schema takes the caller's identity as an argument
-- (`p_owner`, `p_actor`) and runs as its owner, so it never consults `auth.uid()` and RLS
-- cannot help. While `anon` and `authenticated` held EXECUTE on those functions, the
-- publishable key that ships in the browser bundle was enough to call them directly with
-- someone else's uuid: read an account export, rename a profile, delete an account, or
-- resolve admin rights through `admin_require(p_actor)`.
--
-- The browser has no Supabase client and no table grants; every RPC is issued by the Next
-- server with the secret key (`api-helpers.ts` -> `getServiceClient()`), and authorization
-- is decided there. So the browser-facing roles do not need EXECUTE on anything here.
--
-- New functions must not silently regain it, hence the default privileges.

revoke execute on all functions in schema public from public;
revoke execute on all functions in schema public from anon;
revoke execute on all functions in schema public from authenticated;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon;
alter default privileges in schema public revoke execute on functions from authenticated;
alter default privileges in schema public grant execute on functions to service_role;

notify pgrst, 'reload schema';
