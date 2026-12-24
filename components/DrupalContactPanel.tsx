import ContactPanel, { type ContactPanelProps } from "@/components/ContactPanel";
import { type ContactSectionKey, getContactSection } from "@/lib/contactSections";

/**
 * <ContactPanel> whose heading, text, photo, email, phone and form come from
 * the section's "Webform" post in Drupal (lib/contactSections.ts). Anything
 * empty in Drupal, or the whole section when Drupal can't be reached, falls
 * back to the props (the built-in texts).
 *
 * The form saves to the post's webform; `webform` here is the fallback and
 * gives the status messages and whether "Message" is required. Without
 * Drupal, `mailtoWithoutDrupal` makes the form open the email app instead.
 */
export default async function DrupalContactPanel({
  section,
  mailtoWithoutDrupal = false,
  ...props
}: ContactPanelProps & {
  section: ContactSectionKey;
  webform: NonNullable<ContactPanelProps["webform"]>;
  mailtoWithoutDrupal?: boolean;
}) {
  const drupal = await getContactSection(section, props.webform.lang);
  if (!drupal) return <ContactPanel {...props} webform={mailtoWithoutDrupal ? undefined : props.webform} />;

  return (
    // drp-view marks the section: its content comes from Drupal.
    <div className="drp-view">
      <ContactPanel
        {...props}
        title={drupal.title || props.title}
        text={drupal.text || props.text}
        image={drupal.image?.url ?? props.image}
        imageAlt={drupal.image ? drupal.image.alt : props.imageAlt}
        remoteImage={Boolean(drupal.image)}
        // Drupal decides: an empty email/phone there hides that line.
        email={drupal.email}
        phone={drupal.phone}
        webform={{ ...props.webform, id: drupal.webform ?? props.webform.id }}
      />
    </div>
  );
}
