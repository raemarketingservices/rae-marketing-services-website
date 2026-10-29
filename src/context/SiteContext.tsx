import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@clerk/react';
import { api, reportError } from '../lib/api';
import type { ProjectItem } from '../types';

export interface SectionBlock {
  id: string;
  name: string;
  visible: boolean;
  order: number;
}

export interface SiteConfig {
  colors: {
    primaryBlue: string;
    lightBlue: string;
    darkNavy: string;
    grayLight: string;
    grayDark: string;
  };
  hero: {
    headlineMain: string;
    headlineGradient: string;
    subheadline: string;
    description: string;
    ctaPrimary: string;
    ctaSecondary: string;
    badgeText: string;
    heroMode: 'image';
    customImageUrl: string;
  };
  sections: SectionBlock[];
  portfolioItems: ProjectItem[];
  appsPortal: {
    badge: string;
    title: string;
    description: string;
    itbisRate: number;
    propinaRate: number;
  };
  animations?: {
    speed: 'normal' | 'slow' | 'fast';
    enableFloating: boolean;
    enableGlows: boolean;
  };
  sectionTexts?: {
    valuePropTitle?: string;
    valuePropSubtitle?: string;
    aboutTitle?: string;
    aboutSubtitle?: string;
    servicesTitle?: string;
    servicesSubtitle?: string;
    whyRaeTitle?: string;
    whyRaeSubtitle?: string;
    processTitle?: string;
    processSubtitle?: string;
    resultsTitle?: string;
    resultsSubtitle?: string;
    ctaTitle?: string;
    ctaSubtitle?: string;
    ctaButtonText?: string;
    contactTitle?: string;
    contactSubtitle?: string;
    contactBadge?: string;
  };
}

export interface ContactMessage {
  id: string;
  name: string;
  company: string;
  email: string;
  whatsapp: string;
  service: string;
  message: string;
  status: 'unread' | 'read' | 'replied' | 'archived';
  createdAt: string;
}

export interface BusinessAccount {
  id: string;
  name: string;
  rnc: string;
  ownerName: string;
  email: string;
  whatsapp: string;
  status: 'pending' | 'trial' | 'active' | 'suspended';
  trialDays: number;
  trialEndsAt: string;
  allowedApps: string[];
  createdAt: string;
  notes?: string;
}

export interface InvoiceItem {
  id: string;
  businessId: string;
  invoiceNumber: string;
  clientName: string;
  clientRnc: string;
  clientEmail?: string;
  clientPhone?: string;
  items: {
    description: string;
    quantity: number;
    price: number;
    total: number;
  }[];
  subtotal: number;
  itbis: number;
  propinaLegal: number;
  total: number;
  status: 'paid' | 'pending';
  date: string;
  dueDate?: string;
  notes?: string;
}

export interface ExpenseItem {
  id: string;
  businessId: string;
  description: string;
  category: string;
  amount: number;
  supplier: string;
  date: string;
  notes?: string;
}

export interface EmployeeItem {
  id: string;
  businessId: string;
  fullName: string;
  position: string;
  department: string;
  salary: number;
  phone: string;
  email: string;
  hireDate: string;
  status: 'active' | 'inactive';
}

export interface InventoryItem {
  id: string;
  businessId: string;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  minQuantity: number;
  costPrice: number;
  salePrice: number;
}

interface SiteContextType {
  config: SiteConfig;
  updateColors: (colors: SiteConfig['colors']) => void;
  updateHero: (hero: Partial<SiteConfig['hero']>) => void;
  updateSections: (sections: SectionBlock[]) => void;
  toggleSectionVisibility: (sectionId: string) => void;
  moveSectionOrder: (sectionId: string, direction: 'up' | 'down') => void;
  updatePortfolioItems: (items: ProjectItem[]) => void;
  updateAppsPortalConfig: (portal: Partial<SiteConfig['appsPortal']>) => void;
  updateAnimations: (anim: Partial<NonNullable<SiteConfig['animations']>>) => void;
  updateSectionTexts: (texts: Partial<NonNullable<SiteConfig['sectionTexts']>>) => void;
  resetToDefaults: () => void;

  // Contact messages
  messages: ContactMessage[];
  addMessage: (msg: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>) => Promise<any>;
  markMessageStatus: (id: string, status: ContactMessage['status']) => void;
  deleteMessage: (id: string) => void;

  // Businesses
  businesses: BusinessAccount[];
  updateBusinessStatus: (id: string, status: BusinessAccount['status'], trialDays?: number) => void;
  updateBusinessApps: (id: string, allowedApps: string[]) => void;

  // Operations
  invoices: InvoiceItem[];
  addInvoice: (inv: Omit<InvoiceItem, 'id'>) => Promise<any>;
  deleteInvoice: (id: string) => void;
  expenses: ExpenseItem[];
  addExpense: (exp: Omit<ExpenseItem, 'id'>) => Promise<any>;
  deleteExpense: (id: string) => void;
  employees: EmployeeItem[];
  addEmployee: (emp: Omit<EmployeeItem, 'id'>) => Promise<any>;
  deleteEmployee: (id: string) => void;
  inventory: InventoryItem[];
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => Promise<any>;
  deleteInventoryItem: (id: string) => void;

  // Active logged-in business
  activeBusiness: BusinessAccount | null;
  logoutBusiness: () => void;

  // Sync state
  isCloudflareSynced: boolean;
}

// ─── Defaults ────────────────────────────────────────────────────────────────

const defaultSections: SectionBlock[] = [
  { id: 'hero', name: 'Hero Principal', visible: true, order: 1 },
  { id: 'appsPortal', name: 'Portal de Aplicaciones Estratégicas', visible: true, order: 2 },
  { id: 'valueProp', name: 'Propuesta de Valor (3 Pilares)', visible: true, order: 3 },
  { id: 'about', name: 'Sobre Nosotros (Misión / Visión / Valores)', visible: true, order: 4 },
  { id: 'services', name: 'Servicios (Bento Grid)', visible: true, order: 5 },
  { id: 'whyRae', name: '¿Por qué RAE? (4 Pilares)', visible: true, order: 6 },
  { id: 'process', name: 'Proceso de Trabajo (Roadmap)', visible: true, order: 7 },
  { id: 'portfolio', name: 'Portafolio (Trabajo que habla por nosotros)', visible: false, order: 8 },
  { id: 'results', name: 'Resultados e Impacto', visible: true, order: 9 },
  { id: 'cta', name: 'Llamada a la Acción (CTA)', visible: true, order: 10 },
  { id: 'contact', name: 'Formulario de Contacto', visible: true, order: 11 },
];

const defaultHeroConfig: SiteConfig['hero'] = {
  headlineMain: 'SOLUCIONES DIGITALES\nPARA NEGOCIOS',
  headlineGradient: 'QUE QUIEREN MÁS.',
  subheadline: 'Transformamos ideas en experiencias digitales que ayudan a tu negocio a crecer.',
  description: 'Estrategia, diseño y tecnología trabajando juntos para crear una presencia digital que realmente genere impacto.',
  ctaPrimary: 'Impulsa tu negocio',
  ctaSecondary: 'Explorar servicios',
  badgeText: 'Ideas • Estrategia • Resultados',
  heroMode: 'image',
  customImageUrl: 'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1200&q=80',
};

const defaultColors: SiteConfig['colors'] = {
  primaryBlue: '#2D4AFF',
  lightBlue: '#4EA1FF',
  darkNavy: '#0F2D6B',
  grayLight: '#F2F4F8',
  grayDark: '#333333',
};

const defaultAppsPortal: SiteConfig['appsPortal'] = {
  badge: 'RAE Marketing APPs',
  title: 'Portal digital de aplicaciones estratégicas',
  description: 'Accede de forma unificada a las herramientas de control estratégico que tenemos desplegadas para tus operaciones. Nuestra suite líder: RAE Business Management & Vault System.',
  itbisRate: 18,
  propinaRate: 10,
};

const defaultAnimations: NonNullable<SiteConfig['animations']> = {
  speed: 'normal',
  enableFloating: true,
  enableGlows: true,
};

const defaultSectionTexts: NonNullable<SiteConfig['sectionTexts']> = {
  valuePropTitle: 'Estrategia, creatividad y tecnología al servicio de tu negocio.',
  valuePropSubtitle: 'No hacemos acciones aisladas. Creamos soluciones digitales que se complementan entre sí para atraer prospectos, mejorar tu imagen y multiplicar tus conversiones.',
  aboutTitle: 'Más que una agencia, un aliado para hacer crecer tu presencia digital.',
  aboutSubtitle: 'Creemos que los negocios no necesitan más publicaciones al azar: necesitan una estrategia clara, una imagen visual prémium y sistemas digitales que generen confianza y ventas reales.',
  servicesTitle: 'Soluciones integrales para cada etapa de tu crecimiento digital.',
  servicesSubtitle: 'Un ecosistema completo diseñado para marcas que quieren liderar su sector con diseño prémium, automatización y campañas efectivas.',
  whyRaeTitle: 'Por qué los negocios eligen trabajar con nosotros.',
  whyRaeSubtitle: 'Combinamos dirección de arte prémium con ingeniería de conversión y automatización para que tu inversión digital genere un retorno medible.',
  processTitle: 'Un proceso estructurado para construir resultados sólidos.',
  processSubtitle: 'Desde el análisis de tu negocio hasta el lanzamiento y la optimización continua, te acompañamos con claridad en cada paso.',
  resultsTitle: 'Métricas reales para marcas que buscan impacto comercial.',
  resultsSubtitle: 'Cada página web, campaña y automatización que construimos tiene un objetivo claro: generar resultados para tu empresa.',
  ctaTitle: '¿Listo para llevar la presencia digital de tu negocio al siguiente nivel?',
  ctaSubtitle: 'Hablemos de tus metas y diseñemos una solución digital que realmente te ayude a crecer y diferenciarte en el mercado.',
  ctaButtonText: 'Conversar por WhatsApp',
  contactTitle: 'Hagamos grandes cosas juntos.',
  contactSubtitle: 'Completa el formulario o escríbenos directamente. Analizaremos tu proyecto y te responderemos con una propuesta estratégica personalizada.',
  contactBadge: 'Contacto Directo',
};

const initialSiteConfig: SiteConfig = {
  colors: defaultColors,
  hero: defaultHeroConfig,
  sections: defaultSections,
  portfolioItems: [],
  appsPortal: defaultAppsPortal,
  animations: defaultAnimations,
  sectionTexts: defaultSectionTexts,
};

function hexToRgbSpace(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `${r} ${g} ${b}`;
  }
  const r = parseInt(clean.substring(0, 2), 16) || 45;
  const g = parseInt(clean.substring(2, 4), 16) || 74;
  const b = parseInt(clean.substring(4, 6), 16) || 255;
  return `${r} ${g} ${b}`;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const SiteContext = createContext<SiteContextType | undefined>(undefined);

export const SiteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // ── LOCAL config state (synced to Cloudflare siteConfig table) ──────────────
  const [config, setConfig] = useState<SiteConfig>(initialSiteConfig);

  // Active logged-in business (client-side session only)
  const [activeBusiness, setActiveBusiness] = useState<BusinessAccount | null>(null);

  const { getToken, isSignedIn, userId } = useAuth();
  const currentUser=useRef(userId);currentUser.current=userId;
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [businesses, setBusinesses] = useState<BusinessAccount[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isCloudflareSynced, setSynced] = useState(false);
  const reload = useCallback(async () => {
    const remote = await api('config');
    if (remote) setConfig(prev => ({...prev, ...remote, hero: {...prev.hero,...remote.hero,heroMode:'image'}}));
    setSynced(true);
    const session = await api('admin/session');
    if(currentUser.current!==userId) return;
    if (session.authenticated) {
      setMessages(await api('messages'));
      setBusinesses(await api('businesses'));
    } else { setMessages([]); setBusinesses([]); }
    if (isSignedIn) {
      const token = await getToken();
      const biz = await api('businesses/me','GET',undefined,token);
      if(currentUser.current!==userId) return;
      setActiveBusiness(biz);
      const allowed = biz && (biz.status==='active' || (biz.status==='trial' && Date.parse(biz.trialEndsAt)>Date.now()));
      for (const [kind,setter,app] of [['invoices',setInvoices,'invoicing'],['expenses',setExpenses,'expenses'],['employees',setEmployees,'employees'],['inventory',setInventory,'inventory']] as const) {
        const data=allowed && biz.allowedApps.includes(app) ? await api(kind,'GET',undefined,token) : [];
        if(currentUser.current!==userId) return;
        setter(data);
      }
    } else {setActiveBusiness(null);setInvoices([]);setExpenses([]);setEmployees([]);setInventory([]);}
  }, [isSignedIn,userId,getToken]);
  useEffect(() => {
    const refresh = () => {reload().catch(reportError);};
    refresh(); window.addEventListener('rae-refresh',refresh);
    return () => window.removeEventListener('rae-refresh',refresh);
  }, [reload]);
  const mutate = useCallback(async (path:string,method:string,body:unknown) => {
    const result=await api(path,method,body,await getToken());
    if(result?.emailStatus && result.emailStatus!=='sent') reportError(new Error('Acceso guardado. El correo no pudo enviarse; verifica el dominio remitente en Resend.'));
    await reload(); return result;
  },[getToken,reload]);
  const mutUpdateSiteConfig=useCallback((body:any)=>mutate('config','PATCH',body),[mutate]);
  const mutSubmitContact=useCallback((body:any)=>mutate('contact','POST',body),[mutate]);
  const mutUpdateMsgStatus=useCallback((body:any)=>mutate('messages','PATCH',body),[mutate]);
  const mutDeleteMsg=useCallback((body:any)=>mutate('messages','DELETE',body),[mutate]);
  const mutUpdateBizStatus=useCallback((body:any)=>mutate('businesses','PATCH',body),[mutate]);
  const mutUpdateBizApps=useCallback((body:any)=>mutate('businesses','PATCH',body),[mutate]);
  const mutCreateInvoice=useCallback((body:any)=>mutate('invoices','POST',body),[mutate]);
  const mutDeleteInvoice=useCallback((body:any)=>mutate('invoices','DELETE',body),[mutate]);
  const mutCreateExpense=useCallback((body:any)=>mutate('expenses','POST',body),[mutate]);
  const mutDeleteExpense=useCallback((body:any)=>mutate('expenses','DELETE',body),[mutate]);
  const mutCreateEmployee=useCallback((body:any)=>mutate('employees','POST',body),[mutate]);
  const mutDeleteEmployee=useCallback((body:any)=>mutate('employees','DELETE',body),[mutate]);
  const mutCreateInventory=useCallback((body:any)=>mutate('inventory','POST',body),[mutate]);
  const mutDeleteInventory=useCallback((body:any)=>mutate('inventory','DELETE',body),[mutate]);

  // ── Apply live colors & animation switches to document root ───────────────
  useEffect(() => {
    if (config.colors) {
      if (config.colors.primaryBlue) {
        document.documentElement.style.setProperty('--brand-blue-rgb', hexToRgbSpace(config.colors.primaryBlue));
      }
      if (config.colors.lightBlue) {
        document.documentElement.style.setProperty('--brand-light-rgb', hexToRgbSpace(config.colors.lightBlue));
      }
      if (config.colors.darkNavy) {
        document.documentElement.style.setProperty('--brand-navy-rgb', hexToRgbSpace(config.colors.darkNavy));
      }
    }

    if (config.animations) {
      // Speed → CSS duration variable consumed by all floating/pulse animations
      const durations: Record<string, string> = { slow: '10s', normal: '6s', fast: '3s' };
      document.documentElement.style.setProperty(
        '--float-duration',
        durations[config.animations.speed] ?? '6s'
      );

      if (!config.animations.enableFloating) {
        document.documentElement.classList.add('disable-floating');
      } else {
        document.documentElement.classList.remove('disable-floating');
      }

      if (!config.animations.enableGlows) {
        document.documentElement.classList.add('disable-glows');
      } else {
        document.documentElement.classList.remove('disable-glows');
      }
    }
  }, [config.colors, config.animations]);

  // ── Config mutation helpers ───────────────────────────────────────────────

  const pushConfigUpdate = useCallback(
    async (patch: Partial<{
      colors: SiteConfig['colors'];
      hero: SiteConfig['hero'];
      sections: SectionBlock[];
      portfolioItems: ProjectItem[];
      appsPortal: SiteConfig['appsPortal'];
      animations: SiteConfig['animations'];
      sectionTexts: SiteConfig['sectionTexts'];
    }>) => {
      try {
        await mutUpdateSiteConfig(patch as Parameters<typeof mutUpdateSiteConfig>[0]);
      } catch (e) {
        reportError(e);
      }
    },
    [mutUpdateSiteConfig]
  );

  const updateColors = useCallback((colors: SiteConfig['colors']) => {
    setConfig((prev) => ({ ...prev, colors }));
    pushConfigUpdate({ colors });
  }, [pushConfigUpdate]);

  const updateHero = useCallback((hero: Partial<SiteConfig['hero']>) => {
    setConfig((prev) => {
      const merged = { ...prev.hero, ...hero };
      pushConfigUpdate({ hero: merged });
      return { ...prev, hero: merged };
    });
  }, [pushConfigUpdate]);

  const updateSections = useCallback((sections: SectionBlock[]) => {
    setConfig((prev) => ({ ...prev, sections }));
    pushConfigUpdate({ sections });
  }, [pushConfigUpdate]);

  const toggleSectionVisibility = useCallback((sectionId: string) => {
    setConfig((prev) => {
      const sections = prev.sections.map((s) =>
        s.id === sectionId ? { ...s, visible: !s.visible } : s
      );
      pushConfigUpdate({ sections });
      return { ...prev, sections };
    });
  }, [pushConfigUpdate]);

  const moveSectionOrder = useCallback((sectionId: string, direction: 'up' | 'down') => {
    setConfig((prev) => {
      const sorted = [...prev.sections].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((s) => s.id === sectionId);
      if (index === -1) return prev;
      if (direction === 'up' && index > 0) {
        const temp = sorted[index].order;
        sorted[index].order = sorted[index - 1].order;
        sorted[index - 1].order = temp;
      } else if (direction === 'down' && index < sorted.length - 1) {
        const temp = sorted[index].order;
        sorted[index].order = sorted[index + 1].order;
        sorted[index + 1].order = temp;
      }
      pushConfigUpdate({ sections: sorted });
      return { ...prev, sections: sorted };
    });
  }, [pushConfigUpdate]);

  const updatePortfolioItems = useCallback((items: ProjectItem[]) => {
    setConfig((prev) => ({ ...prev, portfolioItems: items }));
    pushConfigUpdate({ portfolioItems: items });
  }, [pushConfigUpdate]);

  const updateAppsPortalConfig = useCallback((portal: Partial<SiteConfig['appsPortal']>) => {
    setConfig((prev) => {
      const merged = { ...prev.appsPortal, ...portal };
      pushConfigUpdate({ appsPortal: merged });
      return { ...prev, appsPortal: merged };
    });
  }, [pushConfigUpdate]);

  const updateAnimations = useCallback((anim: Partial<NonNullable<SiteConfig['animations']>>) => {
    setConfig((prev) => {
      const merged = { ...(prev.animations || defaultAnimations), ...anim };
      pushConfigUpdate({ animations: merged });
      return { ...prev, animations: merged };
    });
  }, [pushConfigUpdate]);

  const updateSectionTexts = useCallback((texts: Partial<NonNullable<SiteConfig['sectionTexts']>>) => {
    setConfig((prev) => {
      const merged = { ...(prev.sectionTexts || defaultSectionTexts), ...texts };
      pushConfigUpdate({ sectionTexts: merged });
      return { ...prev, sectionTexts: merged };
    });
  }, [pushConfigUpdate]);

  const resetToDefaults = useCallback(() => {
    setConfig(initialSiteConfig);
    pushConfigUpdate({
      colors: defaultColors,
      hero: defaultHeroConfig,
      sections: defaultSections,
      appsPortal: defaultAppsPortal,
      animations: defaultAnimations,
      sectionTexts: defaultSectionTexts,
    });
  }, [pushConfigUpdate]);

  // ── Messages ─────────────────────────────────────────────────────────────

  const addMessage = useCallback(
    (msg: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>) => {
      return mutSubmitContact(msg);
    },
    [mutSubmitContact]
  );

  const markMessageStatus = useCallback(
    (id: string, status: ContactMessage['status']) => {
      const found = messages.find((m) => m.id === id);
      const recordId = id;
      mutUpdateMsgStatus({ id: recordId, status }).catch(reportError);
    },
    [messages, mutUpdateMsgStatus]
  );

  const deleteMessage = useCallback(
    (id: string) => {
      const found = messages.find((m) => m.id === id);
      const recordId = id;
      mutDeleteMsg({ id: recordId }).catch(reportError);
    },
    [messages, mutDeleteMsg]
  );

  // ── Businesses ───────────────────────────────────────────────────────────

  const updateBusinessStatus = useCallback(
    (id: string, status: BusinessAccount['status'], trialDays?: number) => {
      const found = businesses.find((b) => b.id === id);
      const recordId = id;
      mutUpdateBizStatus({ id: recordId, status, trialDays }).catch(reportError);
    },
    [businesses, mutUpdateBizStatus]
  );

  const updateBusinessApps = useCallback(
    (id: string, allowedApps: string[]) => {
      const found = businesses.find((b) => b.id === id);
      const recordId = id;
      mutUpdateBizApps({ id: recordId, allowedApps }).catch(reportError);
    },
    [businesses, mutUpdateBizApps]
  );

  // ── Operations ───────────────────────────────────────────────────────────

  const addInvoice = useCallback(
    (inv: Omit<InvoiceItem, 'id'>) => {
      return mutCreateInvoice({
        businessId: inv.businessId,
        invoiceNumber: inv.invoiceNumber,
        clientName: inv.clientName,
        clientRnc: inv.clientRnc,
        clientEmail: inv.clientEmail,
        clientPhone: inv.clientPhone,
        items: inv.items,
        subtotal: inv.subtotal,
        itbis: inv.itbis,
        propinaLegal: inv.propinaLegal,
        total: inv.total,
        status: inv.status,
        date: inv.date,
        notes: inv.notes,
      });
    },
    [mutCreateInvoice]
  );

  const deleteInvoice = useCallback(
    (id: string) => {
      const found = invoices.find((i) => i.id === id);
      const recordId = id;
      mutDeleteInvoice({ id: recordId }).catch(reportError);
    },
    [invoices, mutDeleteInvoice]
  );

  const addExpense = useCallback(
    (exp: Omit<ExpenseItem, 'id'>) => {
      return mutCreateExpense({
        businessId: exp.businessId,
        description: exp.description,
        category: exp.category,
        amount: exp.amount,
        supplier: exp.supplier,
        date: exp.date,
        notes: exp.notes,
      });
    },
    [mutCreateExpense]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const found = expenses.find((e) => e.id === id);
      const recordId = id;
      mutDeleteExpense({ id: recordId }).catch(reportError);
    },
    [expenses, mutDeleteExpense]
  );

  const addEmployee = useCallback(
    (emp: Omit<EmployeeItem, 'id'>) => {
      return mutCreateEmployee({
        businessId: emp.businessId,
        fullName: emp.fullName,
        position: emp.position,
        department: emp.department,
        salary: emp.salary,
        phone: emp.phone,
        email: emp.email,
        hireDate: emp.hireDate,
        status: emp.status,
      });
    },
    [mutCreateEmployee]
  );

  const deleteEmployee = useCallback(
    (id: string) => {
      const found = employees.find((e) => e.id === id);
      const recordId = id;
      mutDeleteEmployee({ id: recordId }).catch(reportError);
    },
    [employees, mutDeleteEmployee]
  );

  const addInventoryItem = useCallback(
    (item: Omit<InventoryItem, 'id'>) => {
      return mutCreateInventory({
        businessId: item.businessId,
        name: item.name,
        sku: item.sku,
        category: item.category,
        quantity: item.quantity,
        minQuantity: item.minQuantity,
        costPrice: item.costPrice,
        salePrice: item.salePrice,
      });
    },
    [mutCreateInventory]
  );

  const deleteInventoryItem = useCallback(
    (id: string) => {
      const found = inventory.find((i) => i.id === id);
      const recordId = id;
      mutDeleteInventory({ id: recordId }).catch(reportError);
    },
    [inventory, mutDeleteInventory]
  );

  // ── Business Auth ─────────────────────────────────────────────────────────

  const logoutBusiness = useCallback(() => {
    setActiveBusiness(null);
  }, []);

  return (
    <SiteContext.Provider
      value={{
        config,
        updateColors,
        updateHero,
        updateSections,
        toggleSectionVisibility,
        moveSectionOrder,
        updatePortfolioItems,
        updateAppsPortalConfig,
        updateAnimations,
        updateSectionTexts,
        resetToDefaults,
        messages,
        addMessage,
        markMessageStatus,
        deleteMessage,
        businesses,
        updateBusinessStatus,
        updateBusinessApps,
        invoices,
        addInvoice,
        deleteInvoice,
        expenses,
        addExpense,
        deleteExpense,
        employees,
        addEmployee,
        deleteEmployee,
        inventory,
        addInventoryItem,
        deleteInventoryItem,
        activeBusiness,
        logoutBusiness,
        isCloudflareSynced,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
};

export const useSite = () => {
  const context = useContext(SiteContext);
  if (!context) {
    throw new Error('useSite must be used within a SiteProvider');
  }
  return context;
};
