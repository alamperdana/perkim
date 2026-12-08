<?php

namespace App\DataTables\Pju;

use App\Models\PjuTitik;
use App\Traits\DatatableHelper;
use Illuminate\Database\Eloquent\Builder as QueryBuilder;
use Yajra\DataTables\EloquentDataTable;
use Yajra\DataTables\Html\Builder as HtmlBuilder;
use Yajra\DataTables\Html\Column;
use Yajra\DataTables\Services\DataTable;

class PjuTitikDataTable extends DataTable
{
    use DatatableHelper;

    public function dataTable(QueryBuilder $query): EloquentDataTable
    {
        return (new EloquentDataTable($query))
            ->addColumn('status_lampu', fn ($row) => $row->statusLampu?->nama ?? '-')
            ->addColumn('kondisi_fisik', fn ($row) => $row->kondisiFisik?->nama ?? '-')
            ->addColumn('wilayah', fn ($row) => $row->wilayah?->nama ?? '-')
            ->addColumn('action', function ($row) {
                $actions = $this->basicActions($row);

                return view('action', compact('actions'));
            })
            ->addIndexColumn()
            ->rawColumns(['action']);
    }

    public function query(PjuTitik $model): QueryBuilder
    {
        return $model->newQuery()->with(['statusLampu:id,nama', 'kondisiFisik:id,nama', 'wilayah:id,nama']);
    }

    public function html(): HtmlBuilder
    {
        return $this->builder()
            ->setTableId('lpju-table')
            ->columns($this->getColumns())
            ->minifiedAjax()
            ->orderBy(1, 'asc')
            ->parameters([
                'scrollX' => true,
                'paging' => true,
            ]);
    }

    public function getColumns(): array
    {
        return [
            Column::make('DT_RowIndex')->title('No')->searchable(false)->orderable(false)->addClass('text-center')->width(30),
            Column::make('kode_pju')->title('Kode PJU'),
            Column::make('kategori')->title('Kategori'),
            Column::make('nama_jalan')->title('Nama Jalan'),
            Column::make('wilayah')->title('Wilayah')->orderable(false)->searchable(false),
            Column::make('status_lampu')->title('Status Lampu')->orderable(false)->searchable(false),
            Column::make('kondisi_fisik')->title('Kondisi Fisik')->orderable(false)->searchable(false),
            Column::computed('action')
                ->exportable(false)
                ->printable(false)
                ->width(60)
                ->addClass('text-center'),
        ];
    }

    protected function filename(): string
    {
        return 'LPJU_'.date('YmdHis');
    }
}
