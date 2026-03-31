import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { request_id } = await req.json();

    // Get the help request
    const requests = await base44.entities.HelpRequest.filter({ id: request_id });
    if (!requests || requests.length === 0) {
      return Response.json({ error: 'Request not found' }, { status: 404 });
    }

    const helpRequest = requests[0];
    const userEmail = helpRequest.user_email;

    // Check if this user was referred
    const referredUser = await base44.asServiceRole.entities.User.filter({ email: userEmail });
    if (!referredUser || referredUser.length === 0 || !referredUser[0].referred_by_code) {
      return Response.json({ message: 'User was not referred' });
    }

    // Find pending referrals for this user
    const referrals = await base44.asServiceRole.entities.Referral.filter({
      referred_email: userEmail,
      status: 'pending'
    });

    if (referrals && referrals.length > 0) {
      const referral = referrals[0];

      // Update referral status
      await base44.asServiceRole.entities.Referral.update(referral.id, {
        status: 'completed',
        first_session_completed: true,
        completed_date: new Date().toISOString()
      });

      // Get referrer and grant them 3 months free membership
      const referrers = await base44.asServiceRole.entities.User.filter({
        email: referral.referrer_email
      });

      if (referrers && referrers.length > 0) {
        const referrer = referrers[0];
        const totalReferrals = referrer.total_referrals || 0;
        
        // Calculate new membership expiry (3 months from now or extend existing)
        let membershipExpires = new Date();
        if (referrer.membership_expires && new Date(referrer.membership_expires) > new Date()) {
          membershipExpires = new Date(referrer.membership_expires);
        }
        membershipExpires.setMonth(membershipExpires.getMonth() + 3);

        await base44.asServiceRole.entities.User.update(referrer.id, {
          is_premium: true,
          membership_expires: membershipExpires.toISOString().split('T')[0],
          total_referrals: totalReferrals + 1
        });
      }

      return Response.json({
        success: true,
        message: 'Referral completed successfully'
      });
    }

    return Response.json({ message: 'No pending referrals found' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});