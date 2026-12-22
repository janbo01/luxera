import { type FC, useEffect, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import { toFa, toLocalPhone } from '../../utils/format'
import AddressFields, { focusFirstIssue, type AddressIssue } from './AddressFields'
import type { AddressForm, Address } from '../../types'

/** saved: a saved address is picked, no form · new: blank form, saved when paying ·
 *  edit: form for the picked saved address, saved back to it. */
export type AddressMode = 'saved' | 'new' | 'edit'

interface AddressStepProps {
  mode: AddressMode
  addr: AddressForm
  savedAddresses: Address[]
  selectedAdr: string | null
  orderNotes: string
  /** What still stops the order; marked on the fields once the shopper tries to continue. */
  issues: AddressIssue[]
  /** Signed in, so the address is kept in the account and a label («خانه») means something. */
  canSaveLabel: boolean
  saveDefault: boolean
  savingEdit: boolean
  editError: string
  onSelectSaved: (adr: Address) => void
  onEditSaved: (adr: Address) => void
  onAddNew: () => void
  onCancelForm: () => void
  onFieldChange: (field: keyof AddressForm, value: string) => void
  onSaveDefaultChange: (v: boolean) => void
  onNotesChange: (v: string) => void
  onSaveEdit: () => void
  onNext: () => void
  /** Guests only: sign in with the number typed into the form. */
  onSignIn?: (phone: string) => void
}

const textareaCls =
  'bg-bg border border-field rounded-sm px-4 py-[13px] text-[15px] text-ink transition font-body w-full outline-none placeholder:text-muted placeholder:font-light focus:border-ink focus:bg-surface focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-ink)_8%,transparent)] resize-y min-h-24 leading-[1.7]'
const fieldCls = 'flex flex-col gap-2 min-w-0'
const labelCls = 'text-[14px] font-medium text-ink flex items-center gap-1.5'
const optCls = 'text-[12px] text-muted font-normal'

const AddressStep: FC<AddressStepProps> = ({
  mode,
  addr,
  savedAddresses,
  selectedAdr,
  orderNotes,
  issues,
  canSaveLabel,
  saveDefault,
  savingEdit,
  editError,
  onSelectSaved,
  onEditSaved,
  onAddNew,
  onCancelForm,
  onFieldChange,
  onSaveDefaultChange,
  onNotesChange,
  onSaveEdit,
  onNext,
  onSignIn,
}) => {
  const hasSaved = savedAddresses.length > 0
  const editing = savedAddresses.find((a) => a.id === selectedAdr)
  // Fields are only marked after a first try, so an empty form doesn't open in red.
  const [tried, setTried] = useState(false)
  const errors = tried ? Object.fromEntries(issues.map((i) => [i.field, i.message])) : {}
  // An incomplete saved address opens its form first; focus waits for the fields to exist.
  const focusPending = useRef(false)
  useEffect(() => {
    if (!focusPending.current || mode === 'saved') return
    focusPending.current = false
    focusFirstIssue('addr', issues)
  }, [mode, issues])

  const handleContinue = () => {
    if (issues.length > 0) {
      setTried(true)
      if (mode === 'saved' && editing) {
        focusPending.current = true
        onEditSaved(editing)
      } else {
        focusFirstIssue('addr', issues)
      }
      return
    }
    if (mode === 'edit') onSaveEdit()
    else onNext()
  }

  return (
    <section className="bg-surface rounded-[var(--radius)] border border-rule p-7 max-[640px]:p-5">
      {/* Pane header */}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-7 pb-5 border-b border-rule">
        <h2 className="t-h3 font-semibold m-0 flex items-center gap-3 whitespace-nowrap">
          <span className="w-8 h-8 rounded-full bg-bg-2 grid place-items-center text-copper shrink-0 [&_svg]:w-[18px] [&_svg]:h-[18px]">
            <Icon name="location" size={18} strokeWidth={1.8} />
          </span>
          آدرس تحویل
        </h2>
        <span className="flex items-center gap-1.5 text-[13px] text-muted [&_svg]:w-3 [&_svg]:h-3 [&_svg]:text-ok">
          <Icon name="shield" size={14} strokeWidth={1.8} />
          اطلاعات شما محرمانه می‌ماند
        </span>
      </div>

      {/* Address book */}
      {hasSaved && (
        <div
          className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2.5 mb-[22px] max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1"
          role="radiogroup"
          aria-label="آدرس‌های ذخیره‌شده"
        >
          {savedAddresses.map((adr) => {
            const isOn = selectedAdr === adr.id && mode !== 'new'
            return (
              <div key={adr.id} className="relative">
                <label
                  htmlFor={`adr-${adr.id}`}
                  className={`relative h-full px-4 pt-4 pb-12 border rounded-sm cursor-pointer transition-[border-color,background,box-shadow] flex flex-col gap-1.5 text-start hover:border-ink-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-1 ${
                    isOn
                      ? 'border-ink bg-surface-2 shadow-[inset_0_0_0_1px_var(--color-ink)]'
                      : 'border-rule bg-bg'
                  }`}
                >
                  <input
                    type="radio"
                    id={`adr-${adr.id}`}
                    name="saved-address"
                    value={adr.id}
                    checked={isOn}
                    onChange={() => onSelectSaved(adr)}
                    className="sr-only"
                  />
                  {/* Check circle */}
                  <span
                    className={`absolute top-3 end-3 w-5 h-5 rounded-full border-[1.5px] grid place-items-center transition [&_svg]:w-2.5 [&_svg]:h-2.5 [&_svg]:stroke-[2.5] ${
                      isOn
                        ? 'bg-ink border-ink text-bg [&_svg]:opacity-100'
                        : 'bg-surface border-field text-surface [&_svg]:opacity-0'
                    }`}
                  >
                    <Icon name="check" size={16} strokeWidth={2.5} />
                  </span>
                  <span className="text-[13px] text-copper">
                    {adr.label}
                    {adr.isDefault ? ' · پیش‌فرض' : ''}
                  </span>
                  <span className="font-heading text-[14px] font-semibold">
                    {adr.fullName} · <bdi dir="ltr">{toFa(`0${toLocalPhone(adr.phone)}`)}</bdi>
                  </span>
                  <span className="text-[13px] text-ink-2 leading-[1.5] line-clamp-2">
                    {adr.province}، {adr.city}، {adr.street}
                  </span>
                  {/* Footer divider — the edit action sits below it */}
                  <span aria-hidden className="mt-auto pt-2.5 border-b border-rule" />
                </label>
                <button
                  type="button"
                  onClick={() => onEditSaved(adr)}
                  className="absolute bottom-0.5 start-2.5 inline-flex items-center gap-1.5 min-h-11 px-1.5 rounded-sm text-[13px] font-medium text-ink-2 bg-transparent cursor-pointer transition-colors duration-[var(--dur-fast)] hover:text-copper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink [&_svg]:w-3.5 [&_svg]:h-3.5"
                  aria-label={`ویرایش آدرس ${adr.label || adr.street}`}
                >
                  <Icon name="edit" size={13} />
                  ویرایش
                </button>
              </div>
            )
          })}
          {/* Add new card */}
          <button
            type="button"
            className={`relative px-4 py-4 border border-dashed rounded-sm cursor-pointer grid place-items-center text-muted text-center gap-1.5 hover:border-ink-2 transition-colors focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 focus-visible:outline-none ${
              mode === 'new' ? 'border-ink bg-surface-2' : 'border-rule bg-bg'
            }`}
            onClick={onAddNew}
            aria-pressed={mode === 'new'}
          >
            <span className="w-8 h-8 rounded-full bg-bg-2 grid place-items-center text-ink [&_svg]:w-4 [&_svg]:h-4">
              <Icon name="plus" size={18} strokeWidth={1.8} />
            </span>
            <span className="text-[13px] font-medium text-ink-2">افزودن آدرس جدید</span>
          </button>
        </div>
      )}

      {mode !== 'saved' && (
        <>
          {hasSaved && (
            <div className="flex items-center justify-between gap-3 mt-[26px] mb-[18px] pt-[22px] border-t border-rule">
              <h3 className="font-heading text-[16px] font-semibold m-0">
                {mode === 'edit'
                  ? `ویرایش آدرس ${editing?.label ? `«${editing.label}»` : 'انتخاب‌شده'}`
                  : 'آدرس جدید'}
              </h3>
              <button
                type="button"
                onClick={onCancelForm}
                className="min-h-11 px-2 text-[13px] text-copper-dark underline underline-offset-4 cursor-pointer hover:text-plum"
              >
                انصراف
              </button>
            </div>
          )}

          <AddressFields
            idPrefix="addr"
            addr={addr}
            onChange={onFieldChange}
            errors={errors}
            showLabel={canSaveLabel}
            onSignIn={onSignIn}
            className="grid grid-cols-2 gap-[18px] max-[1100px]:grid-cols-1"
          />
        </>
      )}

      {/* Order notes */}
      <div className={`grid gap-[18px] ${mode === 'saved' ? 'mt-2' : 'mt-[18px]'}`}>
        <div className={fieldCls}>
          <label htmlFor="order-notes" className={labelCls}>
            یادداشت سفارش <span className={optCls}>(اختیاری)</span>
          </label>
          <textarea
            id="order-notes"
            className={textareaCls}
            value={orderNotes}
            onChange={(e) => onNotesChange(e.target.value.slice(0, 300))}
            placeholder="مثلاً: تماس قبل از تحویل، رنگ دلخواه بسته‌بندی…"
          />
          <div className="font-mono text-[12px] text-muted text-end mt-1">
            {toFa(orderNotes.length)} / ۳۰۰
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-between items-center gap-3.5 mt-7 pt-6 border-t border-rule max-[640px]:flex-col-reverse max-[640px]:items-stretch">
        {mode === 'new' && hasSaved ? (
          <label className="flex items-center gap-2.5 min-h-11 text-[13px] text-muted cursor-pointer select-none group rounded-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink">
            <span
              className={`w-[18px] h-[18px] rounded-xs border flex-shrink-0 grid place-items-center transition duration-[var(--dur-fast)] [&_svg]:w-[10px] [&_svg]:h-[10px] ${saveDefault ? 'bg-ink border-ink text-bg' : 'bg-bg border-field group-hover:border-ink-2'}`}
            >
              {saveDefault && <Icon name="check" size={12} strokeWidth={2.5} />}
            </span>
            <input
              type="checkbox"
              checked={saveDefault}
              onChange={(e) => onSaveDefaultChange(e.target.checked)}
              className="sr-only"
            />
            ذخیره به‌عنوان آدرس پیش‌فرض
          </label>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full font-medium text-sm bg-ink text-bg border-none cursor-pointer transition-[transform,background,color,border-color,opacity] duration-[var(--dur-fast)] hover:enabled:-translate-y-px hover:enabled:bg-plum disabled:opacity-50 disabled:cursor-not-allowed max-[640px]:justify-center"
          disabled={savingEdit}
          aria-busy={savingEdit || undefined}
          aria-describedby={
            issues.length > 0 && (tried || mode === 'saved') ? 'addr-missing' : undefined
          }
          onClick={handleContinue}
        >
          {mode === 'edit' ? (savingEdit ? 'در حال ذخیره…' : 'ذخیره و ادامه') : 'انتخاب روش ارسال'}
          <Icon name="arrow-left" size={16} strokeWidth={1.8} />
        </button>
      </div>
      {editError && (
        <p
          className="mt-3 mb-0 text-[13px] text-sale text-end max-[640px]:text-center"
          role="alert"
        >
          {editError}
        </p>
      )}
      {issues.length > 0 && (tried || mode === 'saved') && (
        <p
          id="addr-missing"
          className="mt-3 mb-0 text-[13px] text-muted text-end max-[640px]:text-center"
          aria-live="polite"
        >
          {mode === 'saved'
            ? `این آدرس کامل نیست. «ویرایش» را بزنید و این موارد را کامل کنید: ${issues.map((i) => i.label).join('، ')}`
            : `برای ادامه، این موارد را کامل کنید: ${issues.map((i) => i.label).join('، ')}`}
        </p>
      )}
    </section>
  )
}

export default AddressStep
