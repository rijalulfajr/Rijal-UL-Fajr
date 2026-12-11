const origin=Deno.env.get('SITE_URL')||'*';
export const corsHeaders={ 'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS' };
