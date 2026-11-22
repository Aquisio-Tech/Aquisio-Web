<?php

use App\Http\Controllers\OrdemCompraPdfController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('app');
});

Route::get('/login', function () {
    return view('app');
})->name('login');

Route::get('/ordens-compra/{ordem}/pdf', [OrdemCompraPdfController::class, 'show'])
    ->middleware(['signed:relative', 'throttle:30,1'])
    ->name('ordens-compra.pdf');

Route::get('/{any}', function () {
    return view('app');
})->where('any', '^(?!api).*$');
