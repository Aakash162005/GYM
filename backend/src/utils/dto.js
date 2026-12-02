export function idOf(value) {
  return value == null ? null : String(value._id || value);
}

export function userDto(user) {
  return {
    id: idOf(user._id),
    role: user.role,
    status: user.status,
    ...(user.email ? { email: user.email } : {}),
    ...(user.phoneE164 ? { phoneE164: user.phoneE164 } : {}),
  };
}

export function memberDto(member) {
  return {
    id: idOf(member._id),
    memberNumber: member.memberNumber,
    fullName: member.fullName,
    ...(member.status ? { status: member.status } : {}),
    ...(member.email ? { email: member.email } : {}),
    ...(member.phoneE164 ? { phoneE164: member.phoneE164 } : {}),
    ...(member.joinedAt ? { joinedAt: member.joinedAt } : {}),
    ...(member.address ? { address: member.address } : {}),
    whatsappConsent: {
      status: member.whatsappConsent?.status || "not_given",
      updatedAt: member.whatsappConsent?.updatedAt || null,
    },
  };
}

export function planDto(plan) {
  return {
    id: idOf(plan._id),
    name: plan.name,
    description: plan.description,
    durationDays: plan.durationDays,
    pricePaise: plan.pricePaise,
    currency: plan.currency,
    ...(plan.isPublished !== undefined ? { isPublished: plan.isPublished } : {}),
    ...(plan.isArchived !== undefined ? { isArchived: plan.isArchived } : {}),
  };
}

export function paymentDto(payment) {
  return {
    id: idOf(payment._id),
    status: payment.status,
    amountDuePaise: payment.amountDuePaise,
    amountCollectedPaise: payment.amountCollectedPaise,
    amountRefundedPaise: payment.amountRefundedPaise,
    currency: payment.currency,
    channel: payment.channel,
    ...(payment.purpose ? { purpose: payment.purpose } : {}),
    ...(payment.memberId ? { memberId: idOf(payment.memberId) } : {}),
    ...(payment.registrationId ? { registrationId: idOf(payment.registrationId) } : {}),
    ...(payment.isClosed !== undefined ? { isClosed: payment.isClosed } : {}),
  };
}

export function membershipDto(membership) {
  return {
    id: idOf(membership._id),
    memberId: idOf(membership.memberId),
    status: membership.status,
    startsOn: membership.startsOn,
    endsOn: membership.endsOn,
    planSnapshot: membership.planSnapshot,
    renewalOfMembershipId: idOf(membership.renewalOfMembershipId),
  };
}
