import { useState } from 'react'
import type { Vendor } from '~/types/partner'
import { deleteVendor, fetchVendors } from '~/services/vendorService'
import VendorForm from '~/components/VendorForm'
import { CrudListPage } from '~/components/common/crud-list-page'
import { VendorDetails } from '~/components/vendors/vendor-details'
import { VendorMergeDialog } from '~/components/vendors/vendor-merge-dialog'
import { VendorsTableSection } from '~/components/vendors/vendors-table-section'

function Vendors() {
  const [merging, setMerging] = useState<{ refresh: () => void; vendor: Vendor; vendors: Vendor[] } | null>(null)

  return (
    <>
      <CrudListPage
        title="Vendors"
        subtitle="Mafuta (fuel), ECIL and other suppliers you buy from and pay. One vendor can have several locations. Manage vendor types in Expense settings."
        entity="vendor"
        retryLink="/vendors"
        fetchRows={fetchVendors}
        removeRow={deleteVendor}
        name={(v) => v.company_name}
        deleteDescription="This cannot be undone. Vendors with expenses or payments cannot be deleted — merge a duplicate into another vendor instead."
        renderDetails={(v) => <VendorDetails vendor={v} />}
        renderForm={(v, onSaved) => <VendorForm key={v?.id ?? 'new'} vendor={v} onSaved={onSaved} />}
        renderList={(h) => <VendorsTableSection vendors={h.rows} onMerge={(vendor) => setMerging({ refresh: h.refresh, vendor, vendors: h.rows })} {...h} />}
      />
      <VendorMergeDialog
        key={merging?.vendor.id ?? 'none'}
        vendor={merging?.vendor ?? null}
        vendors={merging?.vendors ?? []}
        onClose={() => setMerging(null)}
        onMerged={() => merging?.refresh()}
      />
    </>
  )
}

export default Vendors
