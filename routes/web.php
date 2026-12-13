<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\PetaController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\MasterData\UserController;
use App\Http\Controllers\Konfigurasi\MenuController;
use App\Http\Controllers\Konfigurasi\RoleController;
use App\Http\Controllers\MasterData\TahunController;
use App\Http\Controllers\Konfigurasi\AksesRoleController;
use App\Http\Controllers\Konfigurasi\AksesUserController;
use App\Http\Controllers\Konfigurasi\LogActivityController;
use App\Http\Controllers\Konfigurasi\PermissionController;
use App\Http\Controllers\Konfigurasi\PengaturanController;
use App\Http\Controllers\Pju\FotoPerbaikanController;
use App\Http\Controllers\Pju\PjuPerbaikanController;
use App\Http\Controllers\Pju\PjuTitikController;
use App\Http\Controllers\Pju\PjuPanelController;
use App\Http\Controllers\Referensi\JenisJalanController;
use App\Http\Controllers\Referensi\JenisLampuController;
use App\Http\Controllers\Referensi\JenisTiangController;
use App\Http\Controllers\Referensi\KondisiPjuController;
use App\Http\Controllers\Referensi\StatusPjuController;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "web" middleware group. Make something great!
|
*/

Route::get('/', [PetaController::class, 'index'])->name('peta');
Route::get('/peta/data', [PetaController::class, 'data'])->name('peta.data');
Route::get('/peta/lpju', [PetaController::class, 'lpju'])->name('peta.lpju');
Route::get('/peta/panel', [PetaController::class, 'panel'])->name('peta.panel');
// Dibatasi per IP agar layanan Overpass dan Nominatim tidak dibanjiri permintaan.
Route::get('/peta/cari-jalan', [PetaController::class, 'cariJalan'])->middleware('throttle:30,1')->name('peta.cari-jalan');
Route::get('/peta/garis-jalan', [PetaController::class, 'garisJalan'])->middleware('throttle:60,1')->name('peta.garis-jalan');

Route::get('/dashboard', [PetaController::class, 'index'])->name('Dashboard');

Route::middleware('auth')->group(function () {
    Route::post('/set-tahun', function (Request $request) {
        $request->validate(['tahun' => 'required|integer']);
        session(['tahun' => (int) $request->input('tahun')]);
        return back()->with('success', 'Tahun anggaran berhasil diubah.');
    })->name('set-tahun');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('pju/foto/{pjuFoto}', [FotoPerbaikanController::class, 'tampilkan'])->name('pju.foto.tampilkan');

    Route::resource('lpju', PjuTitikController::class);
    Route::resource('perbaikan', PjuPerbaikanController::class)->except(['create', 'show', 'edit']);
    Route::resource('panel', PjuPanelController::class)->except(['create', 'show', 'edit']);

    Route::group(['prefix' => 'referensi', 'as' => 'referensi.'], function () {
        Route::resource('jenis-jalan', JenisJalanController::class)->except(['create', 'show', 'edit'])->parameters(['jenis-jalan' => 'item']);
        Route::resource('jenis-lampu', JenisLampuController::class)->except(['create', 'show', 'edit'])->parameters(['jenis-lampu' => 'item']);
        Route::resource('jenis-tiang', JenisTiangController::class)->except(['create', 'show', 'edit'])->parameters(['jenis-tiang' => 'item']);
        Route::resource('kondisi-pju', KondisiPjuController::class)->except(['create', 'show', 'edit'])->parameters(['kondisi-pju' => 'item']);
        Route::resource('status-pju', StatusPjuController::class)->except(['create', 'show', 'edit'])->parameters(['status-pju' => 'item']);
    });

    Route::group(['prefix' => 'konfigurasi', 'as' => 'konfigurasi.'], function () {
        Route::get('pengaturan', [PengaturanController::class, 'edit'])->name('pengaturan.edit');
        Route::put('pengaturan', [PengaturanController::class, 'update'])->name('pengaturan.update');
        Route::put('menu/sort', [MenuController::class, 'sort'])->name('menu.sort');
        Route::resource('menu', MenuController::class)->except(['create', 'show', 'edit']);
        Route::resource('roles', RoleController::class)->except(['create', 'show', 'edit']);
        Route::resource('permissions', PermissionController::class)->except(['create', 'show', 'edit']);
        Route::get('akses-role', [AksesRoleController::class, 'index'])->name('akses-role.index');
        Route::get('akses-role/{role}/role', [AksesRoleController::class, 'getPermissionsByRole'])->name('akses-role.role');
        Route::put('akses-role/{role}', [AksesRoleController::class, 'update'])->name('akses-role.update');
        Route::get('akses-user', [AksesUserController::class, 'index'])->name('akses-user.index');
        Route::get('akses-user/{user}/user', [AksesUserController::class, 'getPermissionsByUser'])->name('akses-user.user');
        Route::put('akses-user/{user}', [AksesUserController::class, 'update'])->name('akses-user.update');
        Route::get('log-activity', [LogActivityController::class, 'index'])->name('log-activity.index');
    });

    Route::group(['prefix' => 'master-data', 'as' => 'master-data.'], function () {
        Route::resource('users', UserController::class)->except(['create', 'show', 'edit']);
        Route::resource('tahun', TahunController::class);
        Route::get('tahun-arsip', [TahunController::class, 'archive'])->name('tahun.archive');
        Route::post('tahun/{id}/restore', [TahunController::class, 'restore'])->name('tahun.restore');
        Route::delete('tahun/{id}/force-delete', [TahunController::class, 'destroyPermanent'])->name('tahun.forceDelete');
    });
});

Route::get('admin', function () {
    return '<h1>Helo Admin</h1>';
})->middleware(['auth', 'verified', 'role:admin']);

require __DIR__ . '/auth.php';
