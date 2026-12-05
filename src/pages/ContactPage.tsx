import React from 'react';
import { useTenantContext } from '../context/TenantContext';
import ContactView from '../components/ContactView';

export default function ContactPage() {
  const { currentUser, appConfig, setAppConfig } = useTenantContext();

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <ContactView
        user={currentUser}
        supportInfo={appConfig.supportInfo}
        onSupportInfoUpdated={(info) =>
          setAppConfig((prev) => ({ ...prev, supportInfo: info }))
        }
      />
    </div>
  );
}
