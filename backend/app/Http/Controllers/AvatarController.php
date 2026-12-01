<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\File;
use Illuminate\Validation\ValidationException;

class AvatarController extends Controller
{
    private const int MAX_DIMENSION = 512;

    /**
     * One-gesture avatar upload. The frontend downscales to a small JPEG
     * before sending, so the 5MB image rule is a backstop against direct API
     * clients (File::image() already excludes SVG). We also re-encode through
     * GD server-side so EXIF/GPS metadata is guaranteed stripped and only
     * clean JPEG bytes are stored on the public disk.
     * No current_password — parity with name/handle edits.
     */
    public function update(Request $request)
    {
        $request->validate([
            'avatar' => ['required', File::image()->max(5 * 1024)],
        ]);

        $jpegBytes = $this->reencodeAsSquareJpeg($request->file('avatar'));
        $path = 'avatars/'.Str::random(40).'.jpg';

        if (! Storage::disk('public')->put($path, $jpegBytes, 'public')) {
            abort(500, 'Could not store avatar.');
        }

        $user = $request->user();
        $old = $user->avatar_path;

        // Store the new file before deleting the old one — a failed write
        // must never leave the user pointing at nothing.
        $user->forceFill([
            'avatar_path' => $path,
        ])->save();

        if ($old) {
            Storage::disk('public')->delete($old);
        }

        return response()->json(['user' => $user->fresh()]);
    }

    public function destroy(Request $request)
    {
        $user = $request->user();

        // Idempotent: removing an absent avatar succeeds quietly, so the
        // frontend never has to special-case a double click.
        if ($user->avatar_path) {
            Storage::disk('public')->delete($user->avatar_path);
            $user->forceFill(['avatar_path' => null])->save();
        }

        return response()->json(['user' => $user->fresh()]);
    }

    /**
     * Decode the uploaded image, apply any EXIF orientation, center-crop to a
     * square bounded by MAX_DIMENSION, and re-encode as JPEG (stripping all
     * EXIF/IPTC/XMP metadata).
     */
    private function reencodeAsSquareJpeg(UploadedFile $file): string
    {
        $raw = $file->get();
        $source = @imagecreatefromstring($raw);

        if ($source === false) {
            throw ValidationException::withMessages([
                'avatar' => 'The avatar must be a valid image.',
            ]);
        }

        $source = $this->applyExifOrientation($source, $file);
        $width = imagesx($source);
        $height = imagesy($source);
        $side = min($width, $height);
        $target = min($side, self::MAX_DIMENSION);
        $sx = intdiv($width - $side, 2);
        $sy = intdiv($height - $side, 2);

        $canvas = imagecreatetruecolor($target, $target);
        if ($canvas === false) {
            abort(500, 'Could not process avatar.');
        }

        // Fill behind any alpha channel (PNG/WebP/GIF) before JPEG output.
        $white = imagecolorallocate($canvas, 255, 255, 255);
        imagefill($canvas, 0, 0, $white);
        imagecopyresampled($canvas, $source, 0, 0, $sx, $sy, $target, $target, $side, $side);

        ob_start();
        $encoded = imagejpeg($canvas, null, 85);
        $bytes = ob_get_clean();

        if (! $encoded || ! is_string($bytes) || $bytes === '') {
            abort(500, 'Could not encode avatar.');
        }

        return $bytes;
    }

    private function applyExifOrientation(\GdImage $image, UploadedFile $file): \GdImage
    {
        if (! function_exists('exif_read_data') || ! $file->getRealPath()) {
            return $image;
        }

        $exif = @exif_read_data($file->getRealPath());
        $orientation = is_array($exif) ? ($exif['Orientation'] ?? null) : null;

        $angle = match ($orientation) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => null,
        };

        if ($angle === null) {
            return $image;
        }

        $rotated = imagerotate($image, $angle, 0);

        return $rotated !== false ? $rotated : $image;
    }
}
