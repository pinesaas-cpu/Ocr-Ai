'use client';

import { Settings, User, Bell, Shield } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-gray-100">
            <Settings className="w-5 h-5 text-gray-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        </div>
        <p className="text-gray-500 text-sm ml-14">
          Manage your account and preferences.
        </p>
      </div>

      <div className="space-y-6">
        {/* Profile section */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <User className="w-4 h-4 text-gray-500" />
            <h2 className="font-semibold text-gray-900">Profile</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Agency Name
              </label>
              <input
                type="text"
                disabled
                placeholder="Your agency name"
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-600"
              />
              <p className="text-xs text-gray-400 mt-1">
                Contact support to change your agency name.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Email
              </label>
              <input
                type="email"
                disabled
                placeholder="you@agency.com"
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-600"
              />
            </div>
          </div>
        </section>

        {/* Notifications section */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="w-4 h-4 text-gray-500" />
            <h2 className="font-semibold text-gray-900">Notifications</h2>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-800">Email notifications</p>
              <p className="text-xs text-gray-400">Get notified about extraction completions.</p>
            </div>
            <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
              Coming soon
            </span>
          </div>
        </section>

        {/* Security section */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-4 h-4 text-gray-500" />
            <h2 className="font-semibold text-gray-900">Security</h2>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-800">Change password</p>
              <p className="text-xs text-gray-400">Update your account password via Supabase Auth.</p>
            </div>
            <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
              Coming soon
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
