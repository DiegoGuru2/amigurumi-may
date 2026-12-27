/// <reference path="../.astro/types.d.ts" />
import type { AdminSession } from './lib/server/auth';

declare global {
  namespace App {
    interface Locals {
      admin?: AdminSession;
    }
  }
}
