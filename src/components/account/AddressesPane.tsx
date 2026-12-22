import { type FC, useCallback, useEffect, useRef, useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import { toFa, toLocalPhone } from '../../utils/format'
import Icon from '../icons/Icon'
import type { Address, AddressForm } from '../../types'
import { Modal } from '../ui/Modal'
import AddressFields, {
  addressIssues,
  applyAddressField,
  focusFirstIssue,
} from '../checkout/AddressFields'
import UndoToast from '../shared/UndoToast'
import {
  BTN_MUTE,
  BTN_PRIMARY,
  BTN_SM,
  CARD,
  IC_SECT,
  IcoCard,
  IcoEdit,
  IcoHome,
  IcoOffice,
  IcoPhone,
  IcoPin,
  IcoPlus,
  IcoStar,
  IcoTrash,
  SECTION_H,
} from './shared'

/** Footer actions keep the full-size buttons (14px, 44px+), not the compact BTN_SM. */
const FOOT_BTN = 'min-h-11 justify-center'

interface AddressModalProps {
  initial?: Address
  onClose: () => void
}

const AddressModal: FC<AddressModalProps> = ({ initial, onClose }) => {
  const { addAddress, updateAddress } = useAuthStore()
  const [form, setForm] = useState<AddressForm>({
    label: initial?.label ?? 'خانه',
    name: initial?.fullName ?? '',
    phone: initial?.phone ?? '',
    province: initial?.province ?? '',
    city: initial?.city ?? '',
    street: initial?.street ?? '',
    postal: initial?.postalCode ?? '',
  })
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? false)
  const [tried, setTried] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const isEdit = !!initial
  const nameRef = useRef<HTMLInputElement>(null)
  const issues = addressIssues(form)
  const errors = tried ? Object.fromEntries(issues.map((i) => [i.field, i.message])) : {}

  const handleChange = (field: keyof AddressForm, value: string) =>
    setForm((f) => applyAddressField(f, field, value))

  // `disabled` lands only after a re-render; this stops a double click from
  // saving the same address twice.
  const saving = useRef(false)
  const handleSubmit = async () => {
    if (saving.current) return
    saving.current = true
    try {
      await submitOnce()
    } finally {
      saving.current = false
    }
  }

  const submitOnce = async () => {
    // Checkout rejects anything less, so an address saved here must already pass its rules.
    if (issues.length > 0) {
      setTried(true)
      focusFirstIssue('am', issues)
      return
    }
    setLoading(true)
    setError('')
    const data = {
      label: form.label.trim() || 'خانه',
      fullName: form.name.trim(),
      phone: form.phone,
      province: form.province,
      city: form.city.trim(),
      street: form.street.trim(),
      postalCode: form.postal,
      isDefault,
    }
    try {
      if (isEdit) await updateAddress(initial!.id, data)
      else await addAddress(data)
      onClose()
    } catch {
      setError('آدرس ذخیره نشد. اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      onClose={onClose}
      ariaLabel={isEdit ? 'ویرایش آدرس' : 'آدرس جدید'}
      sheetOnPhone
      initialFocus={nameRef}
    >
      <div className="flex flex-col min-h-0">
        {/* Head */}
        <div className="flex items-center justify-between px-6 py-5 pb-[18px] border-b border-rule">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-sm bg-copper/[.12] grid place-items-center text-copper shrink-0 [&_svg]:w-[15px] [&_svg]:h-[15px]">
              <IcoPin />
            </span>
            <h2 className="m-0 text-[15px] font-heading font-bold text-ink">
              {isEdit ? 'ویرایش آدرس' : 'آدرس جدید'}
            </h2>
          </div>
          <button
            className="w-11 h-11 -me-2 rounded-full bg-transparent cursor-pointer text-muted grid place-items-center transition-[background,color] hover:bg-bg-2 hover:text-ink"
            onClick={onClose}
            aria-label="بستن"
          >
            <Icon name="close" size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto min-h-0 flex-1 max-h-[calc(90vh-148px)] flex flex-col gap-[22px]">
          <AddressFields
            idPrefix="am"
            nameRef={nameRef}
            addr={form}
            onChange={handleChange}
            errors={errors}
            showLabel
          />

          {/* Default toggle */}
          <label
            className={`flex items-center gap-2.5 cursor-pointer py-3 px-3.5 rounded-sm border-[1.5px] transition-[border-color,background] select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink ${isDefault ? 'border-ink bg-surface' : 'border-rule bg-bg'}`}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            <span
              className={`w-[18px] h-[18px] rounded-xs border-[1.5px] shrink-0 grid place-items-center transition ${isDefault ? 'border-ink bg-ink' : 'border-field bg-bg'}`}
            >
              <span
                className={`w-[9px] h-[9px] rounded-xs transition-colors ${isDefault ? 'bg-bg' : 'bg-transparent'}`}
              />
            </span>
            <span className="text-[13px] text-ink-2">تنظیم به‌عنوان آدرس پیش‌فرض</span>
          </label>

          {error && (
            <p className="m-0 text-sale text-[13px]" role="alert">
              {error}
            </p>
          )}
        </div>

        {/* Foot */}
        <div className="flex gap-2 flex-row-reverse justify-start px-6 py-4 border-t border-rule">
          <button className={`${BTN_MUTE} ${FOOT_BTN}`} onClick={onClose} disabled={loading}>
            لغو
          </button>
          <button
            className={`${BTN_PRIMARY} ${FOOT_BTN}`}
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'در حال ذخیره…' : isEdit ? 'ذخیره‌ی تغییرات' : 'افزودن آدرس'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Addresses Pane ───────────────────────────────────────────────────────────
const AddressesPane: FC = () => {
  const { addresses: allAddresses, removeAddress, setDefaultAddress } = useAuthStore()
  const [modal, setModal] = useState<{ open: boolean; address?: Address }>({ open: false })
  // A removal waits out the undo toast before it reaches the server; leaving the pane
  // makes it final.
  const [removing, setRemoving] = useState<Address | null>(null)
  const [removeError, setRemoveError] = useState('')
  const removingRef = useRef(removing)
  useEffect(() => {
    removingRef.current = removing
  })
  const commitRemoval = useCallback(
    (adr: Address) => {
      removeAddress(adr.id).catch(() => setRemoveError('آدرس حذف نشد. دوباره تلاش کنید.'))
    },
    [removeAddress],
  )
  useEffect(
    () => () => {
      if (removingRef.current) commitRemoval(removingRef.current)
    },
    [commitRemoval],
  )
  const startRemoval = (adr: Address) => {
    if (removing) commitRemoval(removing)
    setRemoveError('')
    setRemoving(adr)
  }
  const addresses = removing ? allAddresses.filter((a) => a.id !== removing.id) : allAddresses

  const addrIcon = (label: string) => {
    if (label?.includes('کار') || label?.includes('office')) return <IcoOffice />
    return <IcoHome />
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <UndoToast
        toast={
          removing && {
            id: removing.id,
            message: `آدرس «${removing.label || 'بدون عنوان'}» حذف شد`,
          }
        }
        onUndo={() => setRemoving(null)}
        onExpire={() => {
          if (removing) commitRemoval(removing)
          setRemoving(null)
        }}
      />
      {removeError && (
        <p className="m-0 text-[13px] text-sale" role="alert">
          {removeError}
        </p>
      )}
      {modal.open && (
        <AddressModal initial={modal.address} onClose={() => setModal({ open: false })} />
      )}
      <div className={CARD}>
        <div
          className={`${SECTION_H} flex justify-between items-end gap-3 border-b-0 max-[640px]:flex-col max-[640px]:items-start`}
        >
          <div>
            <h2 className="font-heading text-[18px] font-semibold m-0 flex items-center gap-3">
              <span className={IC_SECT}>
                <IcoPin />
              </span>{' '}
              آدرس‌های من
            </h2>
            <p className="m-0 mt-1.5 text-[13px] text-muted ms-11">
              برای خریدهای بعدی می‌توانید چند آدرس ذخیره کنید.
            </p>
          </div>
          <button
            className={`${BTN_PRIMARY} ${BTN_SM} min-h-11 [&_svg]:w-[14px] [&_svg]:h-[14px]`}
            onClick={() => setModal({ open: true })}
          >
            <IcoPlus /> آدرس جدید
          </button>
        </div>
        <div className="px-7 py-2 pb-7 max-[640px]:p-4">
          <div className="grid grid-cols-2 gap-3.5 max-[640px]:grid-cols-1">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className={`relative p-[22px] bg-surface border rounded-[var(--radius)] flex flex-col gap-3.5 transition-[border-color,box-shadow] ${
                  addr.isDefault
                    ? 'border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]'
                    : 'border-rule'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-[5px] rounded-full text-[12px] font-medium [&_svg]:w-[11px] [&_svg]:h-[11px] ${
                      addr.isDefault ? 'bg-ink text-bg' : 'bg-bg-2 text-ink-2'
                    }`}
                  >
                    {addrIcon(addr.label)} {addr.label}
                  </span>
                  {addr.isDefault && (
                    <span className="inline-flex items-center gap-[5px] px-2.5 py-1 bg-copper/[.12] text-copper rounded-full text-[13px] [&_svg]:w-2.5 [&_svg]:h-2.5">
                      <IcoStar /> پیش‌فرض
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="font-heading text-[15px] font-semibold flex items-center gap-2">
                    <span className="text-copper inline-grid place-items-center [&_svg]:w-3.5 [&_svg]:h-3.5">
                      <IcoPin />
                    </span>
                    {addr.fullName}
                  </div>
                  <div className="text-[13px] text-ink-2 leading-[1.7]">
                    {addr.province}، {addr.city}، {addr.street}
                  </div>
                  <div className="flex gap-2.5 flex-wrap text-[13px] text-muted pt-1.5 border-t border-dashed border-rule">
                    <span
                      className="inline-flex items-center gap-1.5 font-mono [&_svg]:w-[11px] [&_svg]:h-[11px]"
                      dir="ltr"
                    >
                      <IcoPhone />
                      {toFa(`0${toLocalPhone(addr.phone)}`)}
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 font-mono [&_svg]:w-[11px] [&_svg]:h-[11px]"
                      dir="ltr"
                    >
                      <IcoCard />
                      {toFa(addr.postalCode)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap justify-between items-center gap-x-2.5 pt-3 border-t border-rule">
                  {addr.isDefault ? (
                    <span className="inline-flex items-center min-h-11 text-[13px] text-muted font-body">
                      آدرس پیش‌فرض
                    </span>
                  ) : (
                    <button
                      className="min-h-11 text-[13px] text-copper bg-transparent border-0 px-0 cursor-pointer font-body hover:underline hover:underline-offset-[3px]"
                      onClick={() => setDefaultAddress(addr.id)}
                    >
                      تنظیم به‌عنوان پیش‌فرض
                    </button>
                  )}
                  <div className="flex gap-1.5">
                    <button
                      className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-lg text-[13px] bg-bg text-ink-2 border border-rule transition cursor-pointer font-body hover:bg-ink hover:text-bg hover:border-ink [&_svg]:w-3 [&_svg]:h-3 [&_svg]:shrink-0"
                      onClick={() => setModal({ open: true, address: addr })}
                    >
                      <IcoEdit />
                      ویرایش
                    </button>
                    <button
                      className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-lg text-[13px] bg-bg text-ink-2 border border-rule transition cursor-pointer font-body hover:bg-sale hover:text-bg hover:border-sale [&_svg]:w-3 [&_svg]:h-3"
                      onClick={() => startRemoval(addr)}
                      aria-label={`حذف آدرس ${addr.label || addr.street}`}
                    >
                      <IcoTrash />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              className="flex items-center justify-center gap-2.5 flex-col border-[1.5px] border-dashed border-rule bg-transparent cursor-pointer min-h-[240px] transition text-ink-2 rounded-[var(--radius)] font-body hover:border-ink hover:bg-surface"
              onClick={() => setModal({ open: true })}
            >
              <span className="w-12 h-12 rounded-full bg-bg-2 grid place-items-center text-copper [&_svg]:w-5 [&_svg]:h-5">
                <IcoPlus />
              </span>
              <span className="font-heading text-sm font-semibold">افزودن آدرس جدید</span>
              <span className="text-[13px] text-muted">می‌توانید تا ۵ آدرس داشته باشید</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AddressesPane
