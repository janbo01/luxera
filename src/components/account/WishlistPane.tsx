import { type FC } from 'react'
import { useWishlistStore } from '../../store/wishlistStore'
import { useCartStore } from '../../store/cartStore'
import { useWishlistUndo } from '../../hooks/useWishlistUndo'
import { toFa } from '../../utils/format'
import { isSoldOut, soldOutLast } from '../../utils/stock'
import { needsChoice } from '../../utils/productChoice'
import ProductCard from '../product/ProductCard'
import UndoToast from '../shared/UndoToast'
import Icon from '../icons/Icon'
import { BTN_CLS } from '../ui/Button'
import { BTN_MUTE, BTN_SM, CARD, IC_SECT, IcoHeart, SECTION_B, SECTION_H } from './shared'

const WishlistPane: FC = () => {
  const items = useWishlistStore((s) => s.items)
  const addToCart = useCartStore((s) => s.addItem)
  const openCart = useCartStore((s) => s.openCart)
  const undo = useWishlistUndo()
  const inStock = items.filter((p) => !isSoldOut(p))
  // Pieces that need a colour or size go through their page, same as their card's button.
  const buyable = inStock.filter((p) => !needsChoice(p))
  const toChoose = inStock.length - buyable.length

  return (
    <div className="flex flex-col gap-[18px]">
      <UndoToast toast={undo.toast} onUndo={undo.undo} onExpire={undo.dismiss} />
      <div className={CARD}>
        <div className={`${SECTION_H} flex justify-between items-end gap-3 flex-wrap`}>
          <div>
            <h2 className="font-heading text-[18px] font-semibold m-0 flex items-center gap-3">
              <span className={IC_SECT}>
                <IcoHeart />
              </span>{' '}
              علاقه‌مندی‌های من
            </h2>
            <p className="m-0 mt-1.5 text-[13px] text-muted ms-11">
              {toFa(items.length)} قطعه ذخیره کرده‌اید.
            </p>
          </div>
          {buyable.length > 0 && (
            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                className={`${BTN_MUTE} ${BTN_SM} min-h-11`}
                onClick={() => {
                  buyable.forEach((p) => addToCart(p))
                  openCart()
                }}
              >
                {toChoose > 0
                  ? `افزودن ${toFa(buyable.length)} قطعه‌ی آماده به سبد`
                  : 'افزودن همه قطعه‌های موجود به سبد'}
              </button>
              {toChoose > 0 && (
                <span className="text-[12.5px] text-muted">
                  {toFa(toChoose)} قطعه نیاز به انتخاب رنگ یا سایز دارد
                </span>
              )}
            </div>
          )}
        </div>
        <div className={SECTION_B}>
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 text-center py-12">
              <span className="w-14 h-14 rounded-full bg-bg-2 grid place-items-center text-plum">
                <Icon name="heart" size={22} />
              </span>
              <p className="m-0 text-[14.5px] text-ink-2 max-w-[36ch] leading-[1.8]">
                هنوز چیزی ذخیره نکرده‌اید. روی قلب هر محصول بزنید تا این‌جا بماند.
              </p>
              <a href="/category/new" className={`${BTN_CLS} mt-1`}>
                دیدن تازه‌ترین مدل‌ها
              </a>
            </div>
          ) : (
            <div className="products grid grid-cols-3 gap-x-3.5 gap-y-7 max-[640px]:grid-cols-2">
              {soldOutLast(items).map((product) => (
                <ProductCard key={product.id} product={product} onAdd={addToCart} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default WishlistPane
