import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { toast } from '@/store/feedbackStore';
import { itemGrantedSpells } from '@/engine/spellcasting';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Screen } from '@/components/layout/Screen';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button } from '@/components/ui/Button';
import { useCharacterStore } from '@/store/characterStore';
import { deriveCharacter } from '@/engine/dndRules';
import { SheetHeader } from '@/components/sheet/SheetHeader';
import { SheetTabs } from '@/components/sheet/SheetTabs';
import { MobileNav } from '@/components/sheet/MobileNav';
import { TabFicha } from '@/components/sheet/TabFicha';
import { TabCombate } from '@/components/sheet/TabCombate';
import { TabInventario } from '@/components/sheet/TabInventario';
import { TabMagias } from '@/components/sheet/TabMagias';
import { TabDescanso } from '@/components/sheet/TabDescanso';
import { DiceRoller } from '@/components/dice/DiceRoller';
import { TabMesa } from '@/components/sheet/TabMesa';
import { TabEvoluir } from '@/components/sheet/TabEvoluir';
import { CharacterEditModal } from '@/components/character/CharacterEditModal';
import { RollModeToggle } from '@/components/dice/RollModeToggle';
import { SheetShortcuts } from '@/components/sheet/useRollShortcuts';
import { useUiStore } from '@/store/uiStore';
import { mayAutoShow } from '@/services/onboardingSync';
import { loadDice3d } from '@/lib/dice3d';
import { downloadCharacterJson } from '@/lib/exportCharacter';
import { prefetchOnIdle } from '@/lib/prefetch';

// diário puxa handouts/NPCs da mesa (código e estilos do palco): só quando a aba abre
const SheetHistoryModal = lazy(() => import('@/components/sheet/SheetHistoryModal').then((m) => ({ default: m.SheetHistoryModal })));
const ShareSheetModal = lazy(() => import('@/components/sheet/ShareSheetModal').then((m) => ({ default: m.ShareSheetModal })));
const TabRetrato = lazy(() => import('@/components/sheet/TabRetrato').then((m) => ({ default: m.TabRetrato })));
const QuickNote = lazy(() => import('@/components/diary/QuickNote').then((m) => ({ default: m.QuickNote })));
const TabDiario = lazy(() => import('@/components/sheet/TabDiario').then((m) => ({ default: m.TabDiario })));

export function CharacterSheet() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const characters = useCharacterStore((s) => s.characters);

  const char = useMemo(() => characters.find((c) => c.id === id), [characters, id]);
  const location = useLocation();
  const [tab, setTab] = useState<string>(() => (location.state as { tab?: string } | null)?.tab ?? 'mesa');
  // a busca geral pode mandar direto para uma aba ("Magias", "Inventário"…)
  const wantedTab = (location.state as { tab?: string } | null)?.tab;
  useEffect(() => {
    if (wantedTab) setTab(wantedTab);
  }, [wantedTab, location.key]);
  const [editing, setEditing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [history, setHistory] = useState(false);

  const derived = useMemo(() => (char ? deriveCharacter(char) : null), [char]);
  // a aba tocada acende na hora; o conteúdo novo vem logo atrás, sem travar o toque
  // (no tablet, a aba Combate leva alguns décimos de segundo para montar)
  const deferredTab = useDeferredValue(tab);
  // ir a um ponto de outra aba (regras, subir de nível): rola só quando o conteúdo dela já montou
  const [scrollTarget, setScrollTarget] = useState<{ tab: string; id: string } | null>(null);
  useEffect(() => {
    if (!scrollTarget || deferredTab !== scrollTarget.tab) return;
    const raf = requestAnimationFrame(() => {
      document.getElementById(scrollTarget.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setScrollTarget(null);
    });
    return () => cancelAnimationFrame(raf);
  }, [deferredTab, scrollTarget]);

  // dados 3D: pré-carrega em segundo plano (a 1ª rolagem já sai em 3D)
  const dice3d = useUiStore((s) => s.dice3d);
  useEffect(() => {
    if (!dice3d) return;
    const warm = () => void loadDice3d(useUiStore.getState().theme);
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(warm);
      return () => w.cancelIdleCallback?.(id);
    }
    const id = setTimeout(warm, 1200);
    return () => clearTimeout(id);
  }, [dice3d]);

  // Retrato e Diário: o pedaço de cada aba já vem no ócio (trocar de aba não espera a rede)
  useEffect(() => prefetchOnIdle('retrato', 'diario'), []);

  // toda rolagem feita com esta ficha aberta entra no histórico dela
  const setActiveChar = useUiStore((s) => s.setActiveChar);
  useEffect(() => {
    setActiveChar(id ?? null);
    return () => setActiveChar(null);
  }, [id, setActiveChar]);

  // 1ª ficha aberta neste aparelho: o tour guiado mostra onde fica cada coisa
  const startTour = useUiStore((s) => s.startTour);
  const sheetTourSeen = useUiStore((s) => !!s.toursSeen.sheet || s.tipsOff);
  const hasChar = !!char;
  useEffect(() => {
    if (!hasChar || sheetTourSeen) return;
    let alive = true;
    const t = setTimeout(() => {
      void mayAutoShow((ui) => !!ui.toursSeen.sheet).then((ok) => alive && ok && startTour('sheet'));
    }, 1300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [hasChar, sheetTourSeen, startTour]);

  if (!char || !derived) {
    return (
      <Screen actions={<Button onClick={() => navigate('/personagens')}>Voltar</Button>}>
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 24 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ink)' }}>Personagem não encontrado</div>
            <p style={{ color: 'var(--muted)' }}>Talvez ele tenha sido removido. Volte para a seleção de heróis.</p>
            <Button variant="gold" onClick={() => navigate('/personagens')} style={{ marginTop: 8 }}>
              Voltar aos heróis
            </Button>
          </div>
        </div>
      </Screen>
    );
  }

  // o conjurador define se a aba Magias aparece
  // a aba Magias aparece para conjuradores e para quem tem magias de itens ou talentos
  const isCaster = derived.isCaster || itemGrantedSpells(char).length > 0;
  const activeTab = tab === 'magias' && !isCaster ? 'ficha' : tab;
  const contentTab = deferredTab === 'magias' && !isCaster ? 'ficha' : deferredTab;

  const exportJson = () => {
    downloadCharacterJson(char);
    toast('Ficha exportada como arquivo JSON.');
  };

  // regras desta ficha: ficam na aba Evoluir; o selo do cabeçalho leva direto ao painel
  const openRules = () => {
    setTab('evoluir');
    setScrollTarget({ tab: 'evoluir', id: 'fv-regras' });
  };

  // "+" do nível no cabeçalho: abre o plano do próximo nível (PV, escolhas) em vez de subir sem elas
  const openLevelUp = () => {
    setTab('evoluir');
    setScrollTarget({ tab: 'evoluir', id: 'fv-subir' });
  };

  const renderTab = () => {
    switch (contentTab) {
      case 'mesa': return <TabMesa char={char} derived={derived} goTab={setTab} />;
      case 'evoluir': return <TabEvoluir char={char} derived={derived} />;
      case 'combate': return <TabCombate char={char} derived={derived} />;
      case 'inventario': return <TabInventario char={char} derived={derived} />;
      case 'magias': return <TabMagias char={char} derived={derived} />;
      case 'descanso': return <TabDescanso char={char} derived={derived} />;
      case 'retrato': return <Suspense fallback={null}><TabRetrato char={char} derived={derived} /></Suspense>;
      case 'diario': return <Suspense fallback={null}><TabDiario char={char} derived={derived} /></Suspense>;
      case 'dados': return <DiceRoller char={char} />;
      default: return <TabFicha char={char} derived={derived} />;
    }
  };

  return (
    <Screen
      scroll
      actions={
        <>
          <RollModeToggle />
          <Button variant="accent" className="fv-hide-mobile" onClick={() => setEditing(true)} style={{ fontSize: 12.5 }}>Editar</Button>
        </>
      }
      menu={[
        { label: 'Editar personagem', icon: 'edit', onClick: () => setEditing(true), mobileOnly: true },
        { label: 'Ficha ilustrada / imprimir', icon: 'print', onClick: () => navigate(`/ficha/${char.id}/imprimir`) },
        { label: 'Histórico e versões', icon: 'history', onClick: () => setHistory(true) },
        { label: 'Exportar ficha (JSON)', icon: 'download', onClick: exportJson },
        {
          label: 'Tour pela ficha',
          icon: 'compass',
          onClick: () => {
            setTab('mesa');
            setTimeout(() => startTour('sheet'), 250);
          },
        },
      ]}
    >
      <div
        className="fv-sheet-wrap"
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: 'clamp(70px,9vh,92px) clamp(14px,3.6vw,40px) calc(86px + env(safe-area-inset-bottom))',
        }}
      >
        {/* na Mesa, o painel de vitais já traz CA/iniciativa/etc. — o cabeçalho fica só com a identidade */}
        <SheetHeader char={char} derived={derived} compact={contentTab === 'mesa' || contentTab === 'retrato'} onShare={() => setSharing(true)} onRules={openRules} onLevelUp={openLevelUp} />

        <div className="fv-desktop-only">
          <SheetTabs active={activeTab} onSelect={setTab} isCaster={isCaster} />
        </div>
        <div style={{ height: 'clamp(16px,2.2vw,22px)' }} className="fv-mobile-only" />

        {renderTab()}
      </div>

      <MobileNav active={activeTab} onSelect={setTab} isCaster={isCaster} />
      <SheetShortcuts char={char} derived={derived} />
      {/* anotação rápida em qualquer aba: vai para os Rabiscos do Diário */}
      <ErrorBoundary scope="anotacao-rapida" silent>
        <Suspense fallback={null}>
          <QuickNote char={char} />
        </Suspense>
      </ErrorBoundary>

      {editing && <CharacterEditModal char={char} onClose={() => setEditing(false)} />}
      {sharing && (
        <Suspense fallback={null}>
          <ShareSheetModal char={char} onClose={() => setSharing(false)} />
        </Suspense>
      )}
      {history && (
        <Suspense fallback={null}>
          <SheetHistoryModal char={char} onClose={() => setHistory(false)} />
        </Suspense>
      )}
    </Screen>
  );
}
