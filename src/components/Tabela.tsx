import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  ColumnDef,
  flexRender,
  SortingState,
  ColumnFiltersState,
  ColumnOrderState,
  VisibilityState,
  FilterFn,
  PaginationState,
} from "@tanstack/react-table";
import { useState, useEffect, useRef } from "react";
import {
  FiSearch,
  FiEye,
  FiArrowUp,
  FiArrowDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiDownload,
} from "react-icons/fi";
import { rankItem } from "@tanstack/match-sorter-utils";
import { Workbook } from "exceljs";
import { saveAs } from "file-saver";

interface TabelaProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  enablePagination?: boolean;
  enableGlobalFilter?: boolean;
  enableColumnFilters?: boolean;
  enableColumnVisibility?: boolean;
  enableColumnOrdering?: boolean;
  className?: string;
  zebra?: boolean;
  initialSorting?: SortingState;
  storageKey?: string;
  initialHiddenColumns?: string[];
  enableExport?: boolean;
  exportFileName?: string;
  // Novas props para paginação manual
  manualPagination?: boolean;
  pagination?: PaginationState;
  onPaginationChange?: (pagination: PaginationState) => void;
  pageCount?: number;
  rowCount?: number;
}

const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
  const itemRank = rankItem(row.getValue(columnId), value);
  addMeta({ itemRank });
  return itemRank.passed;
};

export default function Tabela<T>({
  data,
  columns,
  enablePagination = true,
  enableGlobalFilter = true,
  enableColumnFilters = false,
  enableColumnVisibility = false,
  enableColumnOrdering = false,
  className = "",
  zebra = true,
  initialSorting = [],
  storageKey,
  initialHiddenColumns = [],
  enableExport = true,
  exportFileName = "Tabela",
  // Novas props para paginação manual
  manualPagination = false,
  pagination: externalPagination,
  onPaginationChange,
  pageCount = 0,
  rowCount = 0,
}: TabelaProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnOrder, setColumnOrder] = useState<ColumnOrderState>(
    columns.map((col) => (col as any).accessorKey || col.id!)
  );
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    () => {
      if (storageKey && typeof window !== "undefined") {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          return JSON.parse(saved);
        }
      }

      const initialVisibility: VisibilityState = {};
      initialHiddenColumns.forEach((columnId) => {
        initialVisibility[columnId] = false;
      });
      return initialVisibility;
    }
  );

  // Estado interno para paginação quando não for manual
  const [internalPagination, setInternalPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Determinar qual paginação usar
  const paginationState = manualPagination ? (externalPagination ?? internalPagination) : internalPagination;
  const setPagination = manualPagination ? (onPaginationChange ?? setInternalPagination) : setInternalPagination;

  const exportButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (storageKey && typeof window !== "undefined") {
      localStorage.setItem(storageKey, JSON.stringify(columnVisibility));
    }
  }, [columnVisibility, storageKey]);

  const table = useReactTable({
    data,
    columns,
    enableColumnResizing: false,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      columnOrder,
      pagination: paginationState, // Use paginationState aqui
    },
    filterFns: {
      fuzzy: fuzzyFilter,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnOrderChange: setColumnOrder,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: enablePagination && !manualPagination ? getPaginationRowModel() : undefined,
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: fuzzyFilter,
    enableSortingRemoval: false,
    // Configurações para paginação manual
    manualPagination,
    pageCount: manualPagination ? pageCount : undefined,
    onPaginationChange: setPagination,
  });

  useEffect(() => {
    if (initialSorting.length > 0) {
      table.setSorting(initialSorting);
    }
  }, [initialSorting]);

  const exportToExcel = async () => {
    if (!exportButtonRef.current) return;

    try {
      exportButtonRef.current.classList.add("loading");

      const workbook = new Workbook();
      const worksheet = workbook.addWorksheet("Dados");

      const allColumns = table.getAllLeafColumns();

      const headers = allColumns.map((column) =>
        typeof column.columnDef.header === "string"
          ? column.columnDef.header
          : column.id
      );

      worksheet.addRow(headers);

      const data = table.getFilteredRowModel().rows.map((row) => {
        const rowData: any = {};
        allColumns.forEach((column) => {
          rowData[column.id] = row.getValue(column.id);
        });
        return rowData;
      });

      data.forEach((row) => {
        const rowData = allColumns.map((col) => row[col.id]);
        worksheet.addRow(rowData);
      });

      worksheet.getRow(1).eachCell((cell) => {
        cell.font = { bold: true };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFD9D9D9" },
        };
      });

      worksheet.columns.forEach((column) => {
        if (!column.values) return;
        const maxLength = Math.max(
          ...column.values
            .filter((v) => v != null)
            .map((v) => v.toString().length),
          column.header ? column.header.toString().length : 0
        );
        column.width = Math.min(Math.max(maxLength + 2, 10), 50);
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      saveAs(blob, `${exportFileName}.xlsx`);
    } catch (error) {
      console.error("Erro ao exportar para Excel:", error);
    } finally {
      if (exportButtonRef.current) {
        exportButtonRef.current.classList.remove("loading");
      }
    }
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <span className="space-x-4">
          {enableColumnVisibility && (
            <div className="dropdown">
              <div
                tabIndex={0}
                role="button"
                className="btn btn-ghost btn-outline"
              >
                <FiEye className="mr-1" /> Colunas
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52"
              >
                {table.getAllLeafColumns().map((column) => (
                  <li key={column.id}>
                    <label className="label cursor-pointer">
                      <span>{String(column.columnDef.header)}</span>
                      <input
                        type="checkbox"
                        checked={column.getIsVisible()}
                        onChange={column.getToggleVisibilityHandler()}
                        className="checkbox checkbox-primary"
                      />
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {enableExport && (
            <button
              ref={exportButtonRef}
              className="btn btn-ghost btn-outline"
              onClick={exportToExcel}
            >
              <FiDownload className="mr-1" /> Exportar Excel
            </button>
          )}
        </span>
        {enableGlobalFilter && (
          <div className="join">
            <input
              type="search"
              placeholder="Busca global..."
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="input input-bordered join-item"
            />
            <button className="btn join-item">
              <FiSearch />
            </button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className={`table table-fixed ${zebra ? "table-zebra" : ""}`}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    style={{ width: header.getSize() }}
                    className="relative"
                  >
                    <div
                      className={
                        header.column.getCanSort()
                          ? "cursor-pointer select-none flex items-center"
                          : ""
                      }
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      {{
                        asc: <FiArrowUp className="ml-1" />,
                        desc: <FiArrowDown className="ml-1" />,
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>

                    {enableColumnFilters && header.column.getCanFilter() && (
                      <div className="mt-2">
                        <input
                          type="text"
                          placeholder={`Filtrar...`}
                          value={
                            (header.column.getFilterValue() as string) ?? ""
                          }
                          onChange={(e) =>
                            header.column.setFilterValue(e.target.value)
                          }
                          className="input input-xs input-bordered w-full"
                        />
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} style={{ width: cell.column.getSize() }}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {enablePagination && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="join">
            <button
              className="join-item btn"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <FiChevronsLeft className="text-lg" />
            </button>
            <button
              className="join-item btn"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <FiChevronLeft className="text-lg" />
            </button>
            <button className="join-item btn pointer-events-none">
              Página {table.getState().pagination.pageIndex + 1} de{" "}
              {manualPagination ? pageCount : table.getPageCount()}
            </button>
            <button
              className="join-item btn"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <FiChevronRight className="text-lg" />
            </button>
            <button
              className="join-item btn"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
            >
              <FiChevronsRight className="text-lg" />
            </button>
          </div>

          <select
            className="select select-bordered"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[10, 20, 30, 40, 50].map((pageSize) => (
              <option key={pageSize} value={pageSize}>
                Exibir {pageSize} itens
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}