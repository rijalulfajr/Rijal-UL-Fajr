import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,'Content-Type':'application/json'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:corsHeaders}); if(req.method!=='POST')return json({error:'Method not allowed'},405);
 try{
  const body=await req.json(), c=body.customer||{}, items=body.items||[], method=body.payment_method;
  if(!c.name||!c.phone||!c.address||!c.city||!c.state||!c.postal_code||c.country!=='India')return json({error:'Complete valid Indian delivery details are required.'},400);
  if(!Array.isArray(items)||!items.length||items.length>8||!['cod','razorpay','bank_transfer'].includes(method))return json({error:'Invalid order.'},400);
  const url=Deno.env.get('SUPABASE_URL')!, service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, admin=createClient(url,service);
  const settingsRes=await admin.from('store_settings').select('*').eq('id',1).single();const settings=settingsRes.data;const privateRes=await admin.from('private_store_settings').select('*').eq('id',1).single();const privateSettings=privateRes.data;
  if(method==='cod'&&!settings?.cod_enabled)return json({error:'Cash on Delivery is currently unavailable.'},400);
  if(method==='razorpay'&&!settings?.online_payments_enabled)return json({error:'Online payments are not activated by the store yet.'},400);
  let subtotal=0,lines=[] as any[];
  for(const item of items){const {data:p,error}=await admin.from('products').select('*').eq('id',item.product_id).eq('is_active',true).single();if(error||!p)return json({error:'A selected product is unavailable.'},400);const qty=Number(item.quantity),size=String(item.size);if(!Number.isInteger(qty)||qty<1||qty>10||!['S','M','L','XL','XXL'].includes(size))return json({error:'Invalid size or quantity.'},400);const stock=Number(p.size_stock?.[size]||0);if(stock<qty)return json({error:`Insufficient stock for size ${size}.`},409);subtotal+=p.price*qty;lines.push({product:p,size,qty,unit_price:p.price,line_total:p.price*qty});}
  if(subtotal<=0)return json({error:'Product price is not configured.'},400);
  const shipping=Number(settings?.domestic_shipping_flat||0),total=subtotal+shipping,orderNo='RUF-'+Date.now().toString().slice(-8);
  let razorpayOrderId=null;
  if(method==='razorpay'){
   const key=Deno.env.get('RAZORPAY_KEY_ID'),secret=Deno.env.get('RAZORPAY_KEY_SECRET');if(!key||!secret)return json({error:'Payment gateway credentials are not configured.'},503);
   const r=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',headers:{'Authorization':'Basic '+btoa(`${key}:${secret}`),'Content-Type':'application/json'},body:JSON.stringify({amount:total*100,currency:'INR',receipt:orderNo,notes:{brand:'RIJAL UL FAJR'}})});const rd=await r.json();if(!r.ok)return json({error:'Could not create payment order.'},502);razorpayOrderId=rd.id;
  }
  const {data:order,error:oe}=await admin.from('orders').insert({order_number:orderNo,customer_name:c.name,email:c.email||null,phone:c.phone,address:c.address,city:c.city,state:c.state,postal_code:c.postal_code,country:'India',customer_note:c.note||null,subtotal,shipping,total,payment_method:method,payment_status:method==='cod'?'cod_due':method==='bank_transfer'?'manual_review':'pending',order_status:'pending',razorpay_order_id:razorpayOrderId}).select().single();if(oe)throw oe;
  for(const line of lines){await admin.from('order_items').insert({order_id:order.id,product_id:line.product.id,product_name:line.product.name,size:line.size,quantity:line.qty,unit_price:line.unit_price,line_total:line.line_total});const next={...line.product.size_stock,[line.size]:Number(line.product.size_stock?.[line.size]||0)-line.qty};await admin.from('products').update({size_stock:next}).eq('id',line.product.id);}
  return json({order_id:order.id,order_number:orderNo,amount:total*100,currency:'INR',razorpay_order_id:razorpayOrderId,razorpay_key_id:Deno.env.get('RAZORPAY_KEY_ID')||null,bank_transfer_details:method==='bank_transfer'?{bank_name:privateSettings?.bank_name,account_holder:privateSettings?.bank_account_holder,account_number:privateSettings?.bank_account_number,ifsc:privateSettings?.bank_ifsc,branch:privateSettings?.bank_branch,upi_id:privateSettings?.upi_id}:null});
 }catch(e){console.error(e);return json({error:'Unable to place order. Please contact the store.'},500)}
});
