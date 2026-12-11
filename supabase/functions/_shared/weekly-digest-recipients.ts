type DigestSubscription = {
  id: string;
  email: string;
  is_verified: boolean | null;
};

/** Select one active subscription per destination, without changing eligibility. */
export function selectDigestRecipients(
  activeSubscriptions: readonly DigestSubscription[],
): DigestSubscription[] {
  const recipients = new Map<string, DigestSubscription>();

  for (const subscription of activeSubscriptions) {
    const email = subscription.email.trim();
    const key = email.toLowerCase();
    const current = recipients.get(key);
    const preference = Number(subscription.is_verified === true) -
      Number(current?.is_verified === true);

    // Keep the verified row when possible; otherwise use a stable tie-breaker.
    if (
      !current || preference > 0 ||
      (preference === 0 && subscription.id < current.id)
    ) {
      recipients.set(key, { ...subscription, email });
    }
  }

  return [...recipients.values()];
}
