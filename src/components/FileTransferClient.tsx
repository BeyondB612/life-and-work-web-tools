'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { useSpace } from '@/hooks/useSpace';
import { LandingView } from '@/components/LandingView';
import { ROOM_CODE_REGEX } from '@/lib/device';

function DarkTransitionFallback() {
  return (
    <div
      className="flex min-h-dvh items-center justify-center bg-[#090d16] text-sm text-slate-400"
      role="status"
      aria-live="polite"
    >
      Loading space...
    </div>
  );
}

const loadWaitingView = () => import('@/components/WaitingView');
const loadSpaceView = () => import('@/components/SpaceView');

const WaitingView = dynamic(() => loadWaitingView().then((mod) => mod.WaitingView), {
  ssr: false,
  loading: DarkTransitionFallback,
});

const SpaceView = dynamic(() => loadSpaceView().then((mod) => mod.SpaceView), {
  ssr: false,
  loading: DarkTransitionFallback,
});

export function FileTransferClient() {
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

  const handleCreateSpace = useCallback(
    (name: string) => {
      void loadSpaceView();
      space.createSpace(name);
    },
    [space]
  );

  const handleJoinSpace = useCallback(
    (code: string, name: string) => {
      void loadWaitingView();
      void loadSpaceView();
      space.joinSpace(code, name);
    },
    [space]
  );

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
      onCreateSpace={handleCreateSpace}
      onJoinSpace={handleJoinSpace}
    />
  );
}
