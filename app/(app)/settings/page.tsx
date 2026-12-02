import { requireUser } from "@/lib/supabase/server";
import { getDict } from "@/lib/i18n";
import { updateProfile } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "الإعدادات" };

export default async function SettingsPage() {
  const { supabase } = await requireUser();
  const { t } = await getDict();
  const { data: profile } = await supabase.from("profiles").select("display_name, preferred_language").single();

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} />
      <div className="card">
        <ActionForm action={updateProfile} messages={{ saved: t.ui.saved }}>
          <div>
            <label className="label" htmlFor="display_name">
              {t.settings.displayName}
            </label>
            <input id="display_name" name="display_name" type="text" defaultValue={profile?.display_name ?? ""} maxLength={60} required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="preferred_language">
              {t.settings.language}
            </label>
            <select id="preferred_language" name="preferred_language" className="input" defaultValue={profile?.preferred_language ?? "ar"}>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
          </div>
          <SubmitButton className="btn w-full" pendingLabel={t.ui.saving}>
            {t.settings.save}
          </SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
