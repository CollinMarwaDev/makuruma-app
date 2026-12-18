import type { FC } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import type { ExpenseFormState } from '~/components/expense-form/use-expense-form'

const button = 'rounded-lg p-1.5 text-muted-foreground hover:bg-surface-2 hover:text-foreground disabled:pointer-events-none disabled:opacity-30'

/** Move up / Move down for an expense line; it only swaps with lines of the same group (extra costs stay after the route lines). */
export const RowMoveButtons: FC<{ form: ExpenseFormState; rowKey: string }> = ({ form, rowKey }) => {
  const row = form.rows.find((r) => r.key === rowKey)
  const group = form.rows.filter((r) => r.isAdditional === row?.isAdditional)
  const position = group.findIndex((r) => r.key === rowKey)

  return (
    <div className="flex">
      <button type="button" disabled={position <= 0} onClick={() => form.moveRow(rowKey, 'up')} aria-label="Move line up" title="Move up" className={button}>
        <ArrowUp size={14} />
      </button>
      <button type="button" disabled={position >= group.length - 1} onClick={() => form.moveRow(rowKey, 'down')} aria-label="Move line down" title="Move down" className={button}>
        <ArrowDown size={14} />
      </button>
    </div>
  )
}
