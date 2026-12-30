'use client';

import { useEffect, useState } from 'react';
import { useSpace } from '@/hooks/useSpace';
import { LandingView } from '@/components/LandingView';
import { WaitingView } from '@/components/WaitingView';
import { SpaceView } from '@/components/SpaceView';
import { ROOM_CODE_REGEX } from '@/lib/device';

export default function FileTransferPage() {
  const space = useSpace();
  const [initialJoinCode, setInitialJoinCode] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const join = params.get('join')?.trim() ?? '';
    if (ROOM_CODE_REGEX.test(join)) {
      setInitialJoinCode(join);
    }
  }, []);

  if (space.phase === 'waiting') {
    return (
      <WaitingView
        roomCode={space.roomCode}
        hostDeviceName={space.waitingHostName}
        safetyCode={space.waitingSafetyCode}
        onCancel={space.leaveSpace}
      />
    );
  }

  if (space.phase === 'active') {
    return (
      <SpaceView
        roomCode={space.roomCode}
        peerId={space.peerId}
        isHost={space.isHost}
        peers={space.peers}
        pendingRequests={space.pendingRequests}
        feed={space.feed}
        transfers={space.transfers}
        fsAccessSupported={space.fsAccessSupported}
        errorMessage={space.errorMessage}
        onDismissError={() => space.setErrorMessage(null)}
        onApprovePeer={space.approvePeer}
        onDenyPeer={space.denyPeer}
        onKickPeer={space.kickPeer}
        onSendText={space.sendText}
        onOfferFiles={space.offerFiles}
        onDownloadFile={space.downloadFile}
        onCancelTransfer={space.cancelTransfer}
        onLeaveSpace={space.leaveSpace}
      />
    );
  }

  return (
    <LandingView
      deviceName={space.deviceName}
      onDeviceNameChange={space.setDeviceName}
      initialJoinCode={initialJoinCode}
      connecting={space.phase === 'connecting'}
      cryptoSupported={space.cryptoSupported}
      errorMessage={space.errorMessage}
      statusNotice={space.statusNotice}
      onDismissAlerts={() => {
        space.setErrorMessage(null);
        space.setStatusNotice(null);
      }}
      onCreateSpace={space.createSpace}
      onJoinSpace={space.joinSpace}
    />
  );
}
