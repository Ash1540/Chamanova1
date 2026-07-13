const { stkPush } = require('../config/mpesa');
const Contribution = require('../models/Contribution');
const Repayment = require('../models/Repayment');
const Loan = require('../models/Loan');
const Member = require('../models/Member');
const AuditLog = require('../models/AuditLog');

// @desc    Initiate M-Pesa STK Push for contribution
// @route   POST /api/mpesa/contribute
const initiateContribution = async (req, res) => {
    try {
        const { memberId, amount, phone } = req.body;

        if (!memberId || !amount || !phone) {
            return res.status(400).json({
                success: false,
                message: 'Please provide memberId, amount, and phone'
            });
        }

        // Check member exists
        const member = await Member.findById(memberId);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found'
            });
        }

        // Use member's phone if not provided
        const phoneToUse = phone || member.phone;

        // Initiate STK Push
        const response = await stkPush(
            phoneToUse,
            amount,
            `CONT-${memberId}`,
            'Chama Contribution'
        );

        // Log
        await AuditLog.create(req.user.id, 'MPESA_CONTRIBUTION',
            `M-Pesa contribution initiated: Member ${memberId}, Amount ${amount}`);

        res.json({
            success: true,
            message: 'M-Pesa payment initiated. Check your phone for STK prompt.',
            data: {
                merchantRequestId: response.MerchantRequestID,
                checkoutRequestId: response.CheckoutRequestID,
                amount,
                phone: phoneToUse
            }
        });

    } catch (error) {
        console.error('M-Pesa contribution error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to initiate M-Pesa payment'
        });
    }
};

// @desc    Initiate M-Pesa STK Push for loan repayment
// @route   POST /api/mpesa/repay
const initiateRepayment = async (req, res) => {
    try {
        const { loanId, amount, phone } = req.body;

        if (!loanId || !amount || !phone) {
            return res.status(400).json({
                success: false,
                message: 'Please provide loanId, amount, and phone'
            });
        }

        // Check loan exists and is active
        const loan = await Loan.findById(loanId);
        if (!loan) {
            return res.status(404).json({
                success: false,
                message: 'Loan not found'
            });
        }

        if (loan.status !== 'active') {
            return res.status(400).json({
                success: false,
                message: 'Loan is not active'
            });
        }

        if (amount > loan.balance) {
            return res.status(400).json({
                success: false,
                message: `Amount exceeds loan balance of ${loan.balance}`
            });
        }

        // Initiate STK Push
        const response = await stkPush(
            phone,
            amount,
            `LOAN-${loanId}`,
            'Loan Repayment'
        );

        // Log
        await AuditLog.create(req.user.id, 'MPESA_REPAYMENT',
            `M-Pesa repayment initiated: Loan ${loanId}, Amount ${amount}`);

        res.json({
            success: true,
            message: 'M-Pesa payment initiated. Check your phone for STK prompt.',
            data: {
                merchantRequestId: response.MerchantRequestID,
                checkoutRequestId: response.CheckoutRequestID,
                amount,
                phone
            }
        });

    } catch (error) {
        console.error('M-Pesa repayment error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to initiate M-Pesa payment'
        });
    }
};

// @desc    M-Pesa Callback URL
// @route   POST /api/mpesa/callback
const mpesaCallback = async (req, res) => {
    try {
        console.log('M-Pesa Callback:', JSON.stringify(req.body));

        const { Body } = req.body;

        if (!Body) {
            return res.json({ ResultCode: 1, ResultDesc: 'Invalid request' });
        }

        const { stkCallback } = Body;
        const { ResultCode, ResultDesc, CheckoutRequestID, MerchantRequestID, CallbackMetadata } = stkCallback;

        if (ResultCode === 0) {
            // Payment successful
            const metadata = {};
            if (CallbackMetadata && CallbackMetadata.Item) {
                CallbackMetadata.Item.forEach(item => {
                    metadata[item.Name] = item.Value;
                });
            }

            const amount = metadata.Amount;
            const mpesaReceiptNumber = metadata.MpesaReceiptNumber;
            const phone = metadata.PhoneNumber;
            const accountReference = Body.stkCallback?.AccountReference || '';

            // Determine if contribution or repayment
            if (accountReference.startsWith('CONT-')) {
                const memberId = accountReference.replace('CONT-', '');
                await Contribution.create(
                    parseInt(memberId),
                    amount,
                    new Date().toISOString().split('T')[0],
                    'mpesa',
                    `M-Pesa: ${mpesaReceiptNumber}`
                );
            } else if (accountReference.startsWith('LOAN-')) {
                const loanId = accountReference.replace('LOAN-', '');
                const loan = await Loan.findById(parseInt(loanId));
                if (loan) {
                    await Repayment.create(
                        parseInt(loanId),
                        loan.member_id,
                        amount,
                        new Date().toISOString().split('T')[0],
                        'mpesa'
                    );
                }
            }

            console.log(`✅ M-Pesa payment successful: ${mpesaReceiptNumber}, Amount: ${amount}`);
        } else {
            console.log(`❌ M-Pesa payment failed: ${ResultDesc}`);
        }

        // Always respond with success to M-Pesa
        res.json({ ResultCode: 0, ResultDesc: 'Callback received' });

    } catch (error) {
        console.error('Callback error:', error);
        res.json({ ResultCode: 0, ResultDesc: 'Callback received' });
    }
};

module.exports = {
    initiateContribution,
    initiateRepayment,
    mpesaCallback
};