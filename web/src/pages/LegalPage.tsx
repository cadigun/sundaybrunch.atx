import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/usePageTitle'

const LegalLayout = ({ title, children }: { title: string; children: ReactNode }) => {
  usePageTitle(`${title} | Pasture`)

  return (
    <div className="min-h-screen bg-[#fff4e8] font-sans text-[#281b37]">
      <div
        className={`mx-auto w-[min(780px,calc(100%-48px))] py-[38px] pb-20 max-[560px]:w-[calc(100%-40px)]
          max-[560px]:pt-6`}
      >
        <header className="flex items-center justify-between pb-[70px] max-[560px]:pb-[55px]">
          <Link className="text-2xl font-extrabold tracking-[-0.1em] text-[#281b37]" to="/">
            pasture
          </Link>
          <Link className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[#685b78]" to="/">
            back home ↗
          </Link>
        </header>
        <h1 className="mb-[18px] text-[clamp(46px,8vw,76px)] font-bold leading-[0.9] tracking-[-0.08em] text-[#281b37]">
          {title}
        </h1>
        <p className="mb-[65px] text-sm text-[#685b78]">Effective date: December 16, 2026</p>
        <div
          className={`border-t border-[rgba(40,27,55,0.22)] pt-9 [&_a]:underline [&_h2]:mb-[11px] [&_h2]:mt-[38px]
            [&_h2]:text-lg [&_h2]:font-bold [&_h2]:tracking-[-0.04em] [&_p]:text-sm [&_p]:leading-[1.75]
            [&_p]:text-[#685b78] [&_ul]:pl-5`}
        >
          {children}
        </div>
        <footer
          className={`mt-[55px] flex gap-[18px] border-t border-[rgba(40,27,55,0.22)] pt-5 font-mono text-[10px]
            uppercase tracking-[0.08em] text-[#685b78]`}
        >
          <Link to="/privacy">privacy</Link>
          <Link to="/terms">terms</Link>
          <Link to="/">pasture</Link>
        </footer>
      </div>
    </div>
  )
}

export const PrivacyPage = () => (
  <LegalLayout title="Privacy policy">
    <p>
      This Privacy Policy explains how Pasture (“Pasture,” “we,” “us,” or “our”) handles personal information when you
      use our website, sign up for updates, participate in events, or otherwise interact with us.
    </p>
    <h2>What we collect</h2>
    <p>
      We collect personal information you choose to provide or submit through Pasture, including contact and profile
      information, information related to event participation, and communications with us. The information involved
      depends on how you interact with Pasture. We also collect certain device and usage information when you use the
      website, such as browser and page interaction data. Cookies and similar technologies may be used for these
      purposes.
    </p>
    <h2>How we use information</h2>
    <p>
      We use personal information to operate, maintain, secure, and improve Pasture; coordinate and administer events;
      communicate with you about Pasture and your participation; respond to questions; prevent misuse; and comply with
      legal obligations.
    </p>
    <h2>Analytics and service providers</h2>
    <p>
      We use service providers to host and operate Pasture and support communications, security, analytics, and other
      business operations. For example, Google Analytics may be used when analytics are enabled. These providers
      process information for us in connection with their services and may have their own privacy policies. We may also
      disclose personal information when reasonably necessary to comply with law, protect rights and safety, prevent
      fraud or misuse, or support a business transfer.
    </p>
    <h2>Advertising and sale of information</h2>
    <p>
      We do not sell personal information for money. We do not knowingly use personal information for targeted
      advertising across unrelated websites.
    </p>
    <h2>Retention and security</h2>
    <p>
      We retain information for as long as reasonably necessary for the purposes described in this Policy, including to
      maintain business records, resolve disputes, enforce agreements, and comply with law. We use reasonable safeguards
      designed to protect information, but no method of transmission or storage is completely secure.
    </p>
    <h2>Age requirement</h2>
    <p>
      Pasture is intended for people who are at least 21 years old. We do not knowingly collect personal information
      from people under 21. If you believe someone under 21 has provided personal information to us, please contact us.
    </p>
    <h2>Updates</h2>
    <p>
      We may revise this Policy from time to time. The current version and its effective date will be posted on this
      page.
    </p>
    <h2>Contact</h2>
    <p>
      Questions about this policy can be sent to <a href="mailto:hello@pasture.place">hello@pasture.place</a>.
    </p>
  </LegalLayout>
)

export const TermsPage = () => (
  <LegalLayout title="Terms of service">
    <p>
      Thanks for visiting Pasture. These Terms explain the rules for using our website, signing up for updates, and
      participating in Pasture. By using Pasture, you agree to these Terms.
    </p>
    <h2>About Pasture</h2>
    <p>Pasture is a social service designed to help Christians meet in real life through gatherings, events, and related activities.</p>
    <h2>Eligibility and information</h2>
    <p>
      Pasture is intended for people who are at least 21 years old. By using Pasture, you confirm that you meet this
      requirement and can enter into these Terms. You agree to provide accurate information and to update it when
      necessary.
    </p>
    <h2>Communications</h2>
    <p>
      We may communicate with you about Pasture, events, and your participation. You agree to provide accurate
      information when using Pasture and to follow any instructions or rules provided for an event.
    </p>
    <h2>Acceptable use</h2>
    <p>
      You may not use Pasture to impersonate, exploit, or harm another person; submit unlawful or unauthorized content;
      infringe someone else’s rights; interfere with the service or its security; scrape or collect information without
      permission; or use Pasture for unlawful, abusive, fraudulent, or commercial purposes without our approval.
    </p>
    <h2>Third-party services and links</h2>
    <p>
      Pasture may link to or use third-party services. Those services have their own terms and policies. Pasture is not
      responsible for third-party services, content, availability, security, or practices.
    </p>
    <h2>Intellectual property</h2>
    <p>
      The Pasture name, logo, website, content, design, and related materials belong to Pasture or its licensors. You
      may not copy, modify, distribute, sell, or create derivative works from them without permission.
    </p>
    <h2>Disclaimers</h2>
    <p>
      To the fullest extent permitted by law, Pasture is provided “as is” and “as available,” without warranties of any
      kind. We do not guarantee that Pasture will always be available, secure, accurate, complete, or error-free.
    </p>
    <h2>Changes</h2>
    <p>
      We may update these Terms from time to time. We will post the updated version on this page and revise the
      effective date. Your continued use of Pasture after an update means you accept the revised Terms, to the extent
      permitted by law.
    </p>
    <h2>Contact</h2>
    <p>
      Questions about these terms can be sent to <a href="mailto:hello@pasture.place">hello@pasture.place</a>.
    </p>
  </LegalLayout>
)
