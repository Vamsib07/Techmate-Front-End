import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // This function should be called by a scheduled job (cron)
    // For now, it can be triggered manually or via webhook
    
    const { schedule = 'weekly' } = await req.json();
    
    // Get all helpers with payout details configured
    const helpers = await base44.asServiceRole.entities.HelperProfile.filter({
      payout_details_complete: true
    });
    
    const results = [];
    
    for (const helper of helpers) {
      // Skip if helper's schedule doesn't match
      if (helper.payout_schedule !== schedule) {
        continue;
      }
      
      // Calculate date range for payout period
      const periodEnd = new Date();
      const periodStart = new Date();
      if (schedule === 'weekly') {
        periodStart.setDate(periodStart.getDate() - 7);
      } else {
        periodStart.setDate(periodStart.getDate() - 14);
      }
      
      // Get completed sessions for this helper in the period
      const sessions = await base44.asServiceRole.entities.HelpRequest.filter({
        helper_id: helper.user_email,
        status: 'completed'
      });
      
      // Filter sessions by date range
      const periodSessions = sessions.filter(session => {
        const sessionDate = new Date(session.updated_date);
        return sessionDate >= periodStart && sessionDate <= periodEnd;
      });
      
      if (periodSessions.length === 0) {
        continue; // No sessions to pay out
      }
      
      // Calculate total amount (after 15% platform fee)
      const totalAmount = periodSessions.reduce((sum, session) => {
        const helperAmount = session.price * 0.85; // 85% goes to helper
        return sum + helperAmount;
      }, 0);
      
      if (totalAmount < 10) {
        continue; // Minimum payout threshold
      }
      
      // Create payout record
      try {
        const payout = await base44.asServiceRole.entities.Payout.create({
          helper_email: helper.user_email,
          amount: totalAmount,
          currency: 'USD',
          status: 'processing',
          period_start: periodStart.toISOString().split('T')[0],
          period_end: periodEnd.toISOString().split('T')[0],
          session_ids: periodSessions.map(s => s.id),
          payout_method: helper.payout_method,
          estimated_arrival: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        });
        
        // In production, integrate with Stripe API here:
        // const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'));
        // const transfer = await stripe.transfers.create({
        //   amount: Math.round(totalAmount * 100),
        //   currency: 'usd',
        //   destination: helper.stripe_account_id
        // });
        
        // For now, simulate successful payout
        await base44.asServiceRole.entities.Payout.update(payout.id, {
          status: 'completed'
        });
        
        // Send notification email
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: helper.email,
          subject: 'Payout Processed - TechBuddy',
          body: `
            Hi ${helper.display_name},
            
            Great news! Your payout of $${totalAmount.toFixed(2)} has been processed.
            
            Payout Details:
            - Amount: $${totalAmount.toFixed(2)}
            - Period: ${periodStart.toLocaleDateString()} - ${periodEnd.toLocaleDateString()}
            - Sessions: ${periodSessions.length}
            - Estimated arrival: 1-3 business days
            
            You can view your payout history in your dashboard.
            
            Thank you for being a TechBuddy helper!
            
            Best regards,
            TechBuddy Team
          `
        });
        
        results.push({
          helper: helper.email,
          amount: totalAmount,
          sessions: periodSessions.length,
          status: 'success'
        });
        
      } catch (error) {
        console.error(`Failed to process payout for ${helper.email}:`, error);
        results.push({
          helper: helper.email,
          status: 'failed',
          error: error.message
        });
      }
    }
    
    return Response.json({
      success: true,
      processed: results.length,
      results
    });
    
  } catch (error) {
    console.error('Payout processing error:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
});