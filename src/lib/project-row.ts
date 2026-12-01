import type { Database } from "@/integrations/supabase/types";

/**
 * A saved project row. The generated row type also lists the SQL helper `article_problem` as a
 * computed field, which `select("*")` never returns and updates must not send, so it is left out here.
 */
export type ProjectRow = Omit<Database["public"]["Tables"]["projects"]["Row"], "article_problem">;
