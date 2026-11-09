import express from 'express';
import rateLimit from 'express-rate-limit';
import pool from '../config/database.js';
import { fetchVerifiedGumroadSale, validateEnterpriseGumroadSale } from '../services/gumroadService.js';
import { recordGumroadObservation } from '../services/gumroadObservationService.js';
import { syncGumroadSubscription } from '../services/gumroadSyncService.js';
import { validGumroadId } from '../services/gumroadBilling.js';
import { provisionGumroadActivation } from '../services/gumroadActivationService.js';

export function createGumroadRouter({ db=pool, fetchSale=fetchVerifiedGumroadSale,
  sync=syncGumroadSubscription, productId=process.env.GUMROAD_ENTERPRISE_PRODUCT_ID } = {}) {
  const router=express.Router();
  router.post('/webhook', rateLimit({windowMs:60000,limit:60}),
    express.urlencoded({extended:false,limit:'100kb'}), async (req,res) => {
    const saleId=req.body?.sale_id;
    const subscriptionId=req.body?.subscription_id;
    if (!validGumroadId(saleId) && !validGumroadId(subscriptionId)) {
      return res.status(400).json({success:false,message:'A valid sale or subscription identifier is required.'});
    }
    try {
      let verifiedSubscriptionId=subscriptionId;
      let verifiedSale=null;
      if (validGumroadId(saleId)) {
        const sale=await fetchSale(saleId);
        verifiedSale=sale;
        // Reversals must reach reconciliation; purchase identity and price still checked.
        validateEnterpriseGumroadSale({...sale,refunded:false,disputed:false,chargebacked:false},{productId});
        verifiedSubscriptionId=sale.subscriptionId;
        await recordGumroadObservation(db,sale,'sale_notification');
      }
      // Resource labels, email, amount and dates from Ping never affect entitlements.
      if (!verifiedSale) throw new Error('GUMROAD_SALE_REQUIRED_FOR_ACTIVATION');
      const activation = await provisionGumroadActivation({
        sale: verifiedSale,
        db,
        productId,
      });
      const result=await sync(db,verifiedSubscriptionId,{productId});
      return res.json({
        success:true, recorded:true, activated:false,
        activationUrl:activation.activationUrl,
        activationExpiresAt:activation.expiresAt,
        ...result,
      });
    } catch(error) {
      console.error('Gumroad reconciliation failed:',error.message);
      const status=/NOT_CONFIGURED/.test(error.message)?503:
        /MISMATCH|INVALID_|INCOMPLETE|UNPAID|FUTURE_|UNKNOWN_STATUS|ALREADY_ASSIGNED|LIMIT/.test(error.message)?422:502;
      return res.status(status).json({success:false,message:'Unable to reconcile verified Gumroad billing.'});
    }
  });
  return router;
}
export default createGumroadRouter();
