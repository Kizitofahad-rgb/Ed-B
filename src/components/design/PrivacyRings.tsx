/** A simple privacy map showing the student at its centre. */
export function PrivacyRings({
  community = false,
  sponsor = false,
}: {
  community?: boolean;
  sponsor?: boolean;
}) {
  return (
    <div
      className="privacy-rings"
      role="img"
      aria-label={`You are private. Community ${community ? "connected" : "off"}; sponsor ${sponsor ? "connected" : "off"}.`}
    >
      <span className={`privacy-rings__outer${sponsor ? " is-lit" : ""}`}>
        <span className={`privacy-rings__middle${community ? " is-lit" : ""}`}>
          <span className="privacy-rings__you">You</span>
        </span>
      </span>
      <span className="privacy-rings__caption privacy-rings__caption--outer">Sponsor</span>
      <span className="privacy-rings__caption privacy-rings__caption--middle">Community</span>
    </div>
  );
}
