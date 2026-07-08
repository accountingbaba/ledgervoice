import React, { useState } from 'react';
import { Tabs } from '../common/Tabs.jsx';
import { BasePostView } from './BasePostView.jsx';
import { ChannelPanel } from './ChannelPanel.jsx';

const TABS = [
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'email', label: 'Email' },
];

export function ChannelTabs({ draft, advisories }) {
  const [active, setActive] = useState('linkedin');

  return (
    <div>
      <Tabs tabs={TABS} active={active} onChange={setActive} />
      {active === 'linkedin' && <BasePostView text={draft.base_post} />}
      {active === 'instagram' && <ChannelPanel title="Instagram" body={draft.instagram_post} />}
      {active === 'whatsapp' && (
        <ChannelPanel title="WhatsApp" body={draft.whatsapp_post} advisory={advisories?.whatsapp} />
      )}
      {active === 'email' && (
        <ChannelPanel
          title="Email"
          body={draft.email_post}
          subject={draft.email_subject}
          advisory={advisories?.email}
        />
      )}
    </div>
  );
}
