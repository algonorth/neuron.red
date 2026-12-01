<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * The framework's VerifyEmail sends synchronously, adding SMTP latency to
 * every register/resend request. This subclass only pushes it onto the
 * queue — URL generation and mail content are inherited unchanged.
 */
class QueuedVerifyEmail extends VerifyEmail implements ShouldQueue
{
    use Queueable;
}
