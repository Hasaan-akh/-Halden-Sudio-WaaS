import type { ValidationResult } from '@halden-studio/shared-types';
import {
  commonClientConfigSchema,
  validateClientConfig,
  type CommonClientConfig,
} from '@halden-studio/config-schema';

export default function HomePage() {
  const schemaSections = Object.keys(commonClientConfigSchema.innerType().shape);
  const probeResult: ValidationResult<CommonClientConfig> = validateClientConfig(null);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <section className="border border-neutral-800 bg-neutral-900/70 p-8 sm:p-10">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-neutral-400">
          Halden Studio · @halden-studio/site-engine
        </p>
        <h1 className="mb-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Website Engine Initialized
        </h1>
        <p className="mb-6 text-base leading-relaxed text-neutral-300">
          Next.js App Router, React, TypeScript, and Tailwind CSS are configured and wired to
          the shared monorepo packages. No industry modules or client websites are loaded yet.
        </p>

        <div className="space-y-4 border-t border-neutral-800 pt-6 text-sm text-neutral-300">
          <div>
            <h2 className="mb-2 font-medium text-white">
              Workspace Package Integration Check
            </h2>
            <ul className="space-y-1 text-neutral-400">
              <li>
                <span className="text-neutral-200">@halden-studio/config-schema:</span>{' '}
                loaded ({schemaSections.length} top-level schema keys)
              </li>
              <li>
                <span className="text-neutral-200">@halden-studio/shared-types:</span>{' '}
                verified (validator probe returned{' '}
                <code className="text-neutral-200">
                  success={String(probeResult.success)}
                </code>
                )
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
