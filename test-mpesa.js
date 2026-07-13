require('dotenv').config();
const axios = require('axios');

async function test() {
    const auth = Buffer.from(
        `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
    ).toString('base64');

    console.log('Testing M-Pesa Auth...');

    try {
        const response = await axios.get(
            'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
            {
                headers: { Authorization: `Basic ${auth}` },
                timeout: 15000
            }
        );
        console.log('✅ Token:', response.data.access_token.substring(0, 30) + '...');
    } catch (error) {
        console.error('❌ Failed:', error.message);
    }
}

test();