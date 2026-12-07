import { ActionLink } from '../components/shared/ActionLink'
import { SectionHeading } from '../components/shared/SectionHeading'
import { PageFooter, PageHeader } from '../mode/chrome'

/* Any address that is not a page. Pre-rendered as dist/404.html, which the
   host sends with a 404 status. */
export function NotFound() {
  return (
    <>
      <div className="bg-bg font-sans text-ink antialiased">
        <PageHeader />
        <main id="main" tabIndex={-1} className="mx-auto mt-section w-full max-w-page px-6 outline-none lg:px-8">
          <SectionHeading as="h1">Page not found</SectionHeading>
          <p className="mt-4 text-[16px] leading-6 text-ink-2">This page isn&rsquo;t available.</p>
          <div className="mt-8">
            <ActionLink href="/work">See all work</ActionLink>
          </div>
        </main>
      </div>
      <PageFooter />
    </>
  )
}
