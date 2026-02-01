import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ResetPasswordRequest {
  targetUserId: string;
  newPassword?: string;
  generateTemp?: boolean;
  forceReset?: boolean;
}

// Generate a secure temporary password
function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get auth token from request
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    // Create Supabase client with user's auth
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // User client to verify admin status
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Get current user
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    // Verify admin role
    const { data: profile } = await userClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      throw new Error("Forbidden: Admin access required");
    }

    // Parse request
    const { targetUserId, newPassword, generateTemp, forceReset }: ResetPasswordRequest = await req.json();

    if (!targetUserId) {
      throw new Error("Target user ID is required");
    }

    // Use service role client for admin operations
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Determine password to set
    let passwordToSet = newPassword;
    if (generateTemp || !newPassword) {
      passwordToSet = generateTempPassword();
    }

    // Update user's password
    const { error: updateError } = await adminClient.auth.admin.updateUserById(
      targetUserId,
      { password: passwordToSet }
    );

    if (updateError) {
      throw new Error(`Failed to update password: ${updateError.message}`);
    }

    // Update force_password_reset flag if needed
    if (forceReset) {
      await adminClient
        .from("profiles")
        .update({ force_password_reset: true })
        .eq("id", targetUserId);
    }

    // Log the action
    await adminClient.from("admin_audit_logs").insert({
      admin_id: user.id,
      target_user_id: targetUserId,
      action_type: "password_reset",
      description: forceReset 
        ? "Password reset with force change on next login" 
        : "Password reset",
      new_value: { force_reset: forceReset, temp_password: generateTemp || !newPassword },
    });

    return new Response(
      JSON.stringify({
        success: true,
        tempPassword: (generateTemp || !newPassword) ? passwordToSet : undefined,
        message: "Password updated successfully",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in admin-reset-password:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: error.message === "Forbidden: Admin access required" ? 403 : 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
