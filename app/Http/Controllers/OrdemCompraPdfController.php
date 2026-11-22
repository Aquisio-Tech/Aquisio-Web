<?php

namespace App\Http\Controllers;

use App\Models\OrdemCompra;
use App\Services\OrdemCompraPdfService;
use Illuminate\Http\Response;

class OrdemCompraPdfController extends Controller
{
    public function show(int $ordem, OrdemCompraPdfService $pdfService): Response
    {
        $record = OrdemCompra::query()->findOrFail($ordem);

        return $pdfService->toHttpResponse($record, inline: true);
    }
}
