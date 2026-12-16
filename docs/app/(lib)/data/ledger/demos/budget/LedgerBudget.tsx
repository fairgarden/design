'use client'

import { Link } from '@fairgarden/design/actions/link'
import { BudgetLine, BudgetLines, Transaction, TransactionList } from '@fairgarden/design/data/ledger'
import styles from './budget.module.css'

/** The spring budget, and March's transactions. */
export function LedgerBudget() {
  const words = {
    amountsLabel: (actual: string, budget: string) => `${actual} of ${budget}`,
    remainingLabel: (left: string) => `${left} left`,
    overLabel: (over: string) => `${over} over`,
  }
  return (
    <div className={styles.stack}>
      <BudgetLines aria-label="Spring budget">
        <BudgetLine label="Seeds and soil" currency="USD" budget={500} actual={320} {...words} />
        <BudgetLine label="Tools" currency="USD" budget={200} actual={240} overStatusLabel="Over budget" {...words} />
        <BudgetLine label="Events" currency="USD" budget={300} actual={90} {...words} />
      </BudgetLines>
      <TransactionList label="March transactions" currency="USD">
        <Transaction date="2027-03-02" amount={-120} category="Seeds and soil">
          <Link kind="title" href="#seeds">Seed order</Link>
        </Transaction>
        <Transaction date="2027-03-05" amount={20} category="Dues">
          Dues, Maya Ortiz
        </Transaction>
        <Transaction date="2027-03-09" amount={40} category="Tools">
          Refund, hose
        </Transaction>
      </TransactionList>
    </div>
  )
}
