import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

// Supabase Configuration - Loaded from .env (Vite)
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/**
 * Shared API Mock and Utility Functions
 */
export const mockCouponAPI = async (code) => {
    return new Promise(resolve => {
        setTimeout(() => {
            if (code === 'USED123') {
                resolve({ status: 'used', used_at: new Date().toISOString() });
            } else {
                resolve({ status: 'unused', used_at: null });
            }
        }, 800);
    });
};

export const STORAGE_KEY_SESSION = 'mrt_refund_session';

// --- Supabase CRUD Functions ---

/**
 * Sign In - Verify email and access_code from 'users' table
 */
export const signIn = async (email, code) => {
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .eq('access_code', code)
        .single();

    if (error || !data) {
        throw new Error('이메일 또는 접속 코드가 올바르지 않습니다.');
    }
    return data;
};

/**
 * Fetch history with User JOIN
 */
export const getHistory = async (userId = null) => {
    let query = supabase
        .from('refund_requests')
        .select(`
            *,
            users (
                name,
                email,
                role
            )
        `)
        .order('created_at', { ascending: false });

    if (userId) {
        query = query.eq('user_id', userId);
    }

    const { data, error } = await query;
    if (error) {
        console.error('Error fetching history:', error);
        return [];
    }
    return data;
};

/**
 * Save new refund request using user_id (Relational)
 */
export const saveRefund = async (refundData) => {
    const dbPayload = {
        user_id: refundData.userId, // UUID from users table
        mrt_order_id: refundData.orderId,
        purchase_date: refundData.purchaseDate,
        request_date: refundData.date,
        refund_reason: refundData.reason,
        extra_reason: refundData.extraReason || null,
        coupon_code: refundData.couponCode,
        validation_status: 'PASS'
    };

    const { data, error } = await supabase
        .from('refund_requests')
        .insert([dbPayload])
        .select();

    if (error) {
        console.error('Error saving refund:', error);
        throw error;
    }
    return data;
};

/**
 * Fetch all users
 */
export const getUsers = async () => {
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching users:', error);
        return [];
    }
    return data;
};

/**
 * Add a new user
 */
export const addUser = async (userData) => {
    const { data, error } = await supabase
        .from('users')
        .insert([userData])
        .select();

    if (error) {
        console.error('Error adding user:', error);
        throw error;
    }
    return data;
};

/**
 * Delete a user
 */
export const deleteUser = async (userId) => {
    const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', userId);

    if (error) {
        console.error('Error deleting user:', error);
        throw error;
    }
};

export const logout = () => {
    localStorage.removeItem(STORAGE_KEY_SESSION);
    window.location.href = '../index.html';
};

export const checkAuth = (type) => {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY_SESSION));
    if (!session || (type && session.type !== type)) {
        window.location.href = '../index.html';
    }
    return session;
};
