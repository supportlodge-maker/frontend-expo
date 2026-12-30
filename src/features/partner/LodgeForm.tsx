import { digits } from '../../core/format';
import type { LodgeDraft } from '../../core/rules';
import { Card, Field } from '../../ui/kit';
import { PickerField, useCities } from '../../ui/shared';
import { space } from '../../ui/theme';

export const EMPTY_DRAFT: LodgeDraft = { name: '', cityId: 0, area: '', phone: '', description: '' };
/** Shared by "add a lodge" and "edit details". The city cannot change once the lodge exists. */
export function LodgeForm({ value, onChange, fixedCity }: { value: LodgeDraft; onChange: (d: LodgeDraft) => void; fixedCity?: boolean }) {
  const cities = useCities();
  const set = (next: Partial<LodgeDraft>) => onChange({ ...value, ...next });
  return (
    <Card style={{ gap: space.m }}>
      <Field label="Lodge name" value={value.name} onChange={(name) => set({ name })} maxLength={120} />
      {fixedCity ? null : <PickerField label="City" value={value.cityId || null} options={(cities.data ?? []).map((c) => ({ value: c.id, label: c.name, hint: c.state }))} onChange={(cityId) => set({ cityId })} />}
      <Field label="Area or locality" value={value.area} onChange={(area) => set({ area })} maxLength={80} />
      <Field label="Reception phone" prefix="+91" value={value.phone} onChange={(v) => set({ phone: digits(v, 10) })} keyboardType="phone-pad" />
      <Field label="Description for guests" value={value.description} onChange={(description) => set({ description })} multiline maxLength={3000} placeholder="What is nearby, who it suits, what makes a stay easy" hint={`${value.description.length} of 3000`} />
    </Card>
  );
}
