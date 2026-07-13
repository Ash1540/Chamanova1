const axios = require('axios');
require('dotenv').config();

// M-Pesa API URLs
const BASE_URL = process.env.MPESA_ENVIRONMENT === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';

// Get OAuth Token
async function getAccessToken() {
    const auth = Buffer.from(
        `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
    ).toString('base64');

    try {
        const response = await axios.get(
            `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
            {
                headers: {
                    Authorization: `Basic ${auth}`
                }
            }
        );
        return response.data.access_token;
    } catch (error) {
        console.error('M-Pesa Auth Error:', error.response?.data || error.message);
        throw new Error('Failed to get M-Pesa access token');
    }
}

// STK Push (Send payment prompt to user's phone)
async function stkPush(phone, amount, accountReference, description) {
    const token = await getAccessToken();
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const password = Buffer.from(
        `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
    ).toString('base64');

    // Format phone to 254 format
    const formattedPhone = phone.startsWith('0')
        ? '254' + phone.slice(1)
        : phone.startsWith('254')
            ? phone
            : '254' + phone;

    const data = {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(amount),
        PartyA: formattedPhone,
        PartyB: process.env.MPESA_SHORTCODE,
        PhoneNumber: formattedPhone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: accountReference || 'ChamaNova',
        TransactionDesc: description || 'Chama Contribution'
    };

    try {
        const response = await axios.post(
            `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
            data,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                timeout: 30000  // 30 seconds
            }
        );
        return response.data;
    } catch (error) {
        console.error('M-Pesa STK Push Error:', error.response?.data || error.message);
        throw new Error('Failed to initiate M-Pesa payment');
    }
}

module.exports = { stkPush };