<?php

namespace App\Providers;

use Carbon\Carbon;
use App\Models\User;
use Illuminate\Support\ServiceProvider;
use Illuminate\Database\Eloquent\Relations\Relation;
use Intervention\Image\Drivers\Imagick\Driver as ImagickDriver;
use Intervention\Image\ImageManager;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        require_once(app_path('Utils/helper.php'));

        // Driver Imagick dipakai karena mendukung HEIC/HEIF dari perangkat iPhone dan Android.
        $this->app->singleton(ImageManager::class, fn () => new ImageManager(new ImagickDriver()));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Relation::enforceMorphMap([
            'users' => User::class,
        ]);

        Carbon::setLocale('id');
    }
}
