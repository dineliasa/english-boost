import { cn } from '@/lib/cn'

export interface ProfileDraft {
  displayName: string
  grade: 5 | 6 | 7 | 8
  currentUnit: number
  dailyGoalMinutes: number
}

const GRADES = [5, 6, 7, 8] as const
const UNITS = [1, 2, 3, 4, 5, 6]
const GOALS = [10, 15, 20, 30]

function Segmented<T extends number>({ label, hint, options, value, onChange, format }: { label: string; hint?: string; options: readonly T[]; value: T; onChange: (v: T) => void; format: (v: T) => string }) {
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      {hint && <p className="text-small text-fg-muted">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o}
            className={cn(
              'flex min-h-touch min-w-14 cursor-pointer items-center justify-center rounded-control border-2 px-4 font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2',
              value === o ? 'border-line-brand bg-primary text-fg-on-inverse' : 'border-line bg-card hover:border-line-strong',
            )}
          >
            <input type="radio" className="sr-only" checked={value === o} onChange={() => onChange(o)} name={label} />
            {format(o)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function ProfileFields({ value, onChange, error }: { value: ProfileDraft; onChange: (v: ProfileDraft) => void; error?: string }) {
  return (
    <>
      <div>
        <label htmlFor="displayName" className="font-semibold">
          Wie sollen wir dich nennen?
        </label>
        <p className="text-small text-fg-muted">Vorname oder Spitzname reicht.</p>
        <input
          id="displayName"
          value={value.displayName}
          onChange={(e) => onChange({ ...value, displayName: e.target.value })}
          maxLength={24}
          autoComplete="off"
          aria-invalid={!!error}
          aria-describedby={error ? 'displayName-error' : undefined}
          className="mt-2 min-h-14 w-full rounded-control border-2 border-line-strong bg-card px-4 text-body outline-none focus-visible:border-line-brand aria-invalid:border-wrong"
        />
        {error && (
          <p id="displayName-error" className="mt-2 text-small font-semibold text-wrong">
            {error}
          </p>
        )}
      </div>
      <Segmented label="Klasse" options={GRADES} value={value.grade} onChange={(grade) => onChange({ ...value, grade })} format={(g) => `${g}.`} />
      <Segmented
        label="Welche Unit habt ihr gerade in Green Line?"
        hint="Weißt du nicht genau? Nimm Unit 1, du kannst das später ändern."
        options={UNITS}
        value={value.currentUnit}
        onChange={(currentUnit) => onChange({ ...value, currentUnit })}
        format={(u) => `${u}`}
      />
      <Segmented label="Tagesziel" options={GOALS} value={value.dailyGoalMinutes} onChange={(dailyGoalMinutes) => onChange({ ...value, dailyGoalMinutes })} format={(m) => `${m} Min.`} />
    </>
  )
}
