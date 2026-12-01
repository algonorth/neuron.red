<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;

/**
 * Queue-backed twin of the framework's ResetPassword — see
 * QueuedVerifyEmail. The createUrlUsing callback registered in
 * AppServiceProvider still applies (it's static on the parent).
 */
class QueuedResetPassword extends ResetPassword implements ShouldQueue
{
    use Queueable;
}
