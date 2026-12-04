import type { Key, ReactNode } from 'react'

export type TableColumn<Row> = {
  key: string
  header: ReactNode
  cell: (row: Row) => ReactNode
  className?: string
}

type TableProps<Row> = {
  caption: string
  columns: TableColumn<Row>[]
  rows: Row[]
  getRowKey: (row: Row) => Key
  emptyMessage?: string
}

// Table memberi area gulir mendatar di layar kecil dan pesan khusus saat daftar masih kosong.
export default function Table<Row>({
  caption,
  columns,
  emptyMessage = 'Belum ada data untuk ditampilkan.',
  getRowKey,
  rows,
}: TableProps<Row>) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
            {columns.map((column) => (
              <th className={`px-4 py-3 font-medium ${column.className ?? ''}`.trim()} key={column.key} scope="col">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="px-4 py-8 text-center text-sm text-slate-500" colSpan={Math.max(columns.length, 1)}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr className="border-b border-slate-100 last:border-0" key={getRowKey(row)}>
                {columns.map((column) => (
                  <td className={`px-4 py-3 text-slate-700 ${column.className ?? ''}`.trim()} key={column.key}>
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
