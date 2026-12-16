import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://hqobyhbwfboyspnuyhau.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_wl0jFNE7Y314ZaOR7-AefA_yELKAJ_P";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
