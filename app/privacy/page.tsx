import type { Metadata } from 'next'
import { LegalLayout, LegalSection } from '@/components/legal-layout'
import { EBOHOMES_EMAIL } from '@/lib/contact'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How EboHomes collects, uses, and protects your information.',
  alternates: { canonical: '/privacy' },
}

const TOC = [
  { id: 'information-we-collect', label: '1. Information We Collect' },
  { id: 'how-we-collect', label: '2. How Information Is Collected' },
  { id: 'how-we-use', label: '3. How We Use Information' },
  { id: 'ai-processing', label: '4. EboHomes AI & Automated Processing' },
  { id: 'sharing', label: '5. Information Sharing' },
  { id: 'security', label: '6. Data Security' },
  { id: 'retention', label: '7. Data Retention' },
  { id: 'rights', label: '8. Your Rights' },
  { id: 'breach', label: '9. Data Breach Procedures' },
  { id: 'third-party-links', label: '10. Third-Party Links' },
  { id: 'transfers', label: '11. International Transfers' },
  { id: 'minors', label: '12. Children\u2019s Data' },
  { id: 'changes', label: '13. Changes to This Policy' },
  { id: 'contact', label: '14. Contact & Data Requests' },
]

export default function PrivacyPolicyPage() {
  return (
    <LegalLayout title="Privacy Policy" activeHref="/privacy" lastUpdated="3 December 2026" toc={TOC}>
      <p className="text-body text-foreground/85 leading-relaxed">
        EboHomes (&quot;EboHomes&quot;, &quot;we&quot;, &quot;us&quot;) operates a real-estate technology
        platform connecting tenants, landlords, agents and property
        companies in Nigeria. This Privacy Policy explains what information
        we collect, why we collect it, and how it is used, shared and
        protected. It applies to our website, mobile experience, and
        associated communication channels, including WhatsApp. EboHomes is
        the data controller for the personal data described in this
        Policy.
      </p>

      <LegalSection id="information-we-collect" number="1" title="Information We Collect">
        <p>We collect the following categories of information depending on how you use EboHomes:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Account and profile information</strong> &mdash; name, email address, phone number, password, role (tenant, landlord, agent) and profile photo.</li>
          <li><strong>Property and listing information</strong> &mdash; property details, photos, pricing, location, and availability submitted by landlords, agents or property companies.</li>
          <li><strong>Identity and verification information</strong> &mdash; information used to confirm the identity of landlords, agents and, where required, tenants.</li>
          <li><strong>Documents submitted for verification</strong> &mdash; identity documents, ownership or authorization documents, or other evidence submitted to support a verification check.</li>
          <li><strong>Inspection information</strong> &mdash; notes, photos, and outcomes recorded during property inspections carried out by EboHomes or its agents.</li>
          <li><strong>Location information</strong> &mdash; property addresses and, where you permit it, your device location, used to show nearby listings and location-based insights.</li>
          <li><strong>Messages and communications</strong> &mdash; messages exchanged through EboHomes (including WhatsApp-linked conversations) between users, and with our support or AI assistant.</li>
          <li><strong>Bookings and applications</strong> &mdash; inspection bookings, rental applications, and related status information.</li>
          <li><strong>Payment/transaction information</strong> &mdash; records of payments you submit or confirm on the platform, such as proof of payment and payment status. EboHomes does not currently process card or bank payments online. If that changes, we will name the payment provider and update this Policy first.</li>
          <li><strong>Maintenance requests and reports</strong> &mdash; issues, complaints, and correspondence submitted by tenants regarding a property.</li>
          <li><strong>Device, IP, cookies and analytics information</strong> &mdash; device type, browser, IP address, approximate location, and usage data collected through cookies and analytics tools. See our <a href="/cookies" className="font-medium text-primary underline underline-offset-2">Cookie Policy</a> for details.</li>
        </ul>
      </LegalSection>

      <LegalSection id="how-we-collect" number="2" title="How Information Is Collected">
        <p>We collect information when you:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Create an account or complete your profile;</li>
          <li>List, search for, save, or apply for a property;</li>
          <li>Submit documents for verification or request an inspection;</li>
          <li>Communicate with other users, our support team, or the EboHomes AI assistant, including via WhatsApp;</li>
          <li>Make or receive a payment through the platform, where applicable;</li>
          <li>Browse the website or app, through cookies and similar technologies.</li>
        </ul>
        <p>We may also receive limited information from field agents who conduct verification or inspection visits on our behalf.</p>
      </LegalSection>

      <LegalSection id="how-we-use" number="3" title="How EboHomes Uses Information">
        <p>We use the information we collect to:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Create and manage user accounts and match tenants, landlords and agents;</li>
          <li>Display, search and recommend property listings;</li>
          <li>Carry out verification checks and inspections, and record their outcome;</li>
          <li>Facilitate communication, bookings, applications and, where enabled, payments;</li>
          <li>Provide customer support and respond to maintenance reports or complaints;</li>
          <li>Detect, investigate and prevent fraud, scams and misuse of the platform;</li>
          <li>Improve and personalize the EboHomes AI assistant and other platform features;</li>
          <li>Comply with legal obligations and enforce our Terms &amp; Conditions.</li>
        </ul>
        <p>Under the NDPA, we rely on these legal bases:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Your consent</strong> &mdash; for example when you agree to our Terms and this Policy at sign-up, or choose to share your device location or turn on notifications;</li>
          <li><strong>Performing our agreement with you</strong> &mdash; to run your account, listings, bookings and applications;</li>
          <li><strong>Our legitimate interests</strong> &mdash; keeping the platform secure, preventing fraud and improving our service;</li>
          <li><strong>Legal obligations</strong> &mdash; where the law requires us to keep or share information.</li>
        </ul>
      </LegalSection>

      <LegalSection id="ai-processing" number="4" title="EboHomes AI and Automated Processing">
        <p>
          EboHomes uses an AI-powered assistant to help users search for
          properties, understand location and environment information, and
          (for landlords, agents and property companies) manage their
          listings and tenant communications. The AI assistant processes
          the messages and property data you provide to generate responses,
          summaries, and recommendations.
        </p>
        <p>
          Automated outputs from the AI assistant &mdash; such as location
          insights, price guidance, or flagged maintenance issues &mdash;
          are provided to assist your decision-making and do not replace
          independent verification. Significant account or listing
          decisions (such as suspension) are not made solely by automated
          means without human review.
        </p>
      </LegalSection>

      <LegalSection id="sharing" number="5" title="Information Sharing and Third-Party Service Providers">
        <p>We may share information with:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Other users, to the extent necessary to facilitate a booking, inspection, application or tenancy (for example, sharing a tenant&apos;s contact details with a landlord after an inspection is confirmed);</li>
          <li>Service providers who support our operations: Supabase (database, sign-in and file storage), Vercel (hosting and visitor statistics), Cloudinary (image hosting), Google (if you choose &quot;Continue with Google&quot;), WhatsApp Business (Meta), email delivery and browser push-notification services, OpenStreetMap (map tiles and address search when you use maps), and Paystack (online payment processing, when you pay through EboHomes);</li>
          <li>Field agents engaged by EboHomes to carry out verification or inspection visits;</li>
          <li>Regulators, law enforcement, or government bodies where required by law, or as part of any future regulatory data-sharing arrangement, which we will disclose here first;</li>
          <li>A successor entity in the event of a merger, acquisition, or sale of assets, subject to this Policy continuing to apply.</li>
        </ul>
        <p>We do not sell personal information to third parties.</p>
      </LegalSection>

      <LegalSection id="security" number="6" title="Data Security">
        <p>
          We apply reasonable technical and organizational measures &mdash;
          including access controls, encryption in transit, and restricted
          internal access &mdash; to protect information against
          unauthorized access, loss, or misuse. No system is completely
          secure, and we cannot guarantee absolute security.
        </p>
      </LegalSection>

      <LegalSection id="retention" number="7" title="Data Retention">
        <p>
          We retain information for as long as necessary to provide our
          services, comply with legal obligations, resolve disputes, and
          enforce our agreements. Verification documents and inspection
          records may be retained for a longer period to support future
          trust and safety checks. When you ask us to delete your account,
          we delete or anonymise your personal data, except records we must
          keep for legal, fraud-prevention or dispute purposes, such as
          tenancy and payment records.
        </p>
      </LegalSection>

      <LegalSection id="rights" number="8" title="Your Data Protection Rights">
        <p>Under the Nigeria Data Protection Act 2023 (NDPA), you have the right to:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>Access the personal data we hold about you;</li>
          <li>Request correction of inaccurate or incomplete data;</li>
          <li>Request deletion of your data, subject to legal or contractual retention requirements. You can send a deletion request from <a href="/profile/delete-account" className="font-medium text-primary underline underline-offset-2">your profile</a> when signed in;</li>
          <li>Object to or restrict certain processing;</li>
          <li>Withdraw consent where processing is based on consent;</li>
          <li>Lodge a complaint with the Nigeria Data Protection Commission (NDPC).</li>
        </ul>
        <p>To exercise these rights, see <a href="#contact" className="font-medium text-primary underline underline-offset-2">Section 14</a>.</p>
      </LegalSection>

      <LegalSection id="breach" number="9" title="Data Breach Procedures">
        <p>
          If a data breach occurs that is likely to result in a risk to
          your rights and freedoms, we will assess the incident, take
          steps to contain it, and notify the NDPC and affected users in
          line with NDPA requirements and applicable timelines.
        </p>
      </LegalSection>

      <LegalSection id="third-party-links" number="10" title="Third-Party Links and Services">
        <p>
          EboHomes may link to third-party websites or services (for
          example, WhatsApp or Paystack). We are not
          responsible for the privacy practices of those third parties,
          and encourage you to review their own policies.
        </p>
      </LegalSection>

      <LegalSection id="transfers" number="11" title="International Data Transfers">
        <p>
          Some of our service providers store or process data outside
          Nigeria. Our database and file storage (Supabase) are hosted in
          Europe. Hosting and statistics (Vercel), sign-in (Google),
          messaging (WhatsApp/Meta), image hosting, email delivery and map
          services may process data in the United States, Europe or other
          countries. Where data leaves Nigeria, we take steps to ensure an
          adequate level of protection consistent with the NDPA, for
          example by using providers that are bound by data-protection
          commitments.
        </p>
      </LegalSection>

      <LegalSection id="minors" number="12" title="Children's and Minors' Data">
        <p>
          EboHomes is not directed at individuals under the age of 18. You
          must be 18 or older to create an account, and we ask you to
          confirm this at sign-up. We do not knowingly collect personal
          data from minors. If we
          become aware that we have inadvertently collected data from a
          minor, we will take steps to delete it.
        </p>
      </LegalSection>

      <LegalSection id="changes" number="13" title="Changes to This Privacy Policy">
        <p>
          We may update this Policy from time to time. Material changes
          will be communicated through the platform. The &quot;Last
          updated&quot; date at the top of this page reflects the most
          recent revision.
        </p>
      </LegalSection>

      <LegalSection id="contact" number="14" title="Contact and Data Requests">
        <p>
          To ask a question about this Policy or exercise your data
          protection rights, contact us via WhatsApp at{' '}
          <a href="https://wa.me/2349169069445" className="font-medium text-primary underline underline-offset-2">
            +234 916 906 9445
          </a>{' '}
          or through our <a href="/contact" className="font-medium text-primary underline underline-offset-2">Contact page</a>.
          You can also email us at{' '}
          <a href={`mailto:${EBOHOMES_EMAIL}`} className="font-medium text-primary underline underline-offset-2">
            {EBOHOMES_EMAIL}
          </a>.
        </p>
      </LegalSection>
    </LegalLayout>
  )
}
