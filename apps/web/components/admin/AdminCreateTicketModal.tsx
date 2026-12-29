"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Ticket,
  X,
  User,
  Globe,
  CreditCard,
  Server,
  Layers,
  Paperclip,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  BookOpen,
  Users,
  UserCheck,
  AlertCircle,
  Loader2,
  Trash2,
} from "lucide-react";
import SearchableSelect, { SearchableOption } from "../ui/SearchableSelect";
import { fetchWithAuth } from "../../lib/api";
import { useToast } from "../../context/ToastContext";

interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string | null;
  crmCustomerId?: string | null;
  crmCustomer?: {
    companyName?: string | null;
    domains?: any[];
    services?: any[];
    subscriptions?: any[];
  } | null;
  customerCredits?: {
    remainingHours?: number;
    allocatedHours?: number;
  } | null;
}

interface AdminCreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  customers: CustomerSummary[];
  categories: Array<{ id: string; name: string; isActive?: boolean }>;
  teams: Array<{ id: string; name: string }>;
  agents: Array<{ id: string; name: string; role: string }>;
  kbArticles: Array<{ id: string; title: string; slug?: string; categoryId?: string; isPublished?: boolean }>;
  initialCustomerId?: string;
  onTicketCreated: (ticket: any) => Promise<void> | void;
}

type WizardStep = "customer-domain" | "subscription" | "details" | "review";

const PRIORITY_OPTIONS: Array<{
  value: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  label: string;
  desc: string;
  activeClass: string;
}> = [
  {
    value: "LOW",
    label: "Low",
    desc: "General question",
    activeClass: "border-slate-400 bg-slate-500/10 text-slate-700 dark:text-slate-200",
  },
  {
    value: "MEDIUM",
    label: "Medium",
    desc: "Standard issue",
    activeClass: "border-[#38b1f7] bg-[#38b1f7]/10 text-[#0c7fc0] dark:text-[#38b1f7]",
  },
  {
    value: "HIGH",
    label: "High",
    desc: "Urgent impact",
    activeClass: "border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  {
    value: "URGENT",
    label: "Critical",
    desc: "Service down",
    activeClass: "border-red-500 bg-red-500/10 text-red-700 dark:text-red-300",
  },
];

export default function AdminCreateTicketModal({
  isOpen,
  onClose,
  isDark,
  customers,
  categories,
  teams,
  agents,
  kbArticles,
  initialCustomerId = "",
  onTicketCreated,
}: AdminCreateTicketModalProps) {
  const toast = useToast();

  const [step, setStep] = useState<WizardStep>("customer-domain");
  const [customerId, setCustomerId] = useState(initialCustomerId);
  const [customerDetail, setCustomerDetail] = useState<CustomerSummary | null>(null);
  const [loadingCustomerCrm, setLoadingCustomerCrm] = useState(false);

  // Domain / Subscription / Service
  const [domainId, setDomainId] = useState("");
  const [affectedDomain, setAffectedDomain] = useState("");
  const [useCustomDomain, setUseCustomDomain] = useState(false);
  const [subscriptionId, setSubscriptionId] = useState("");
  const [serviceId, setServiceId] = useState("");

  // Ticket Details
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH" | "URGENT">("MEDIUM");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  // Routing / Assignment
  const [teamId, setTeamId] = useState("");
  const [agentId, setAgentId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep("customer-domain");
      setCustomerId(initialCustomerId || "");
      setCustomerDetail(null);
      setDomainId("");
      setAffectedDomain("");
      setUseCustomDomain(false);
      setSubscriptionId("");
      setServiceId("");
      setTitle("");
      setCategoryId("");
      setPriority("MEDIUM");
      setDescription("");
      setFiles([]);
      setTeamId("");
      setAgentId("");
      setErrorMsg(null);
    }
  }, [isOpen, initialCustomerId]);

  // Fetch full customer CRM details (domains, subscriptions + services) whenever customerId changes
  useEffect(() => {
    if (!isOpen || !customerId) {
      setCustomerDetail(null);
      return;
    }

    let cancelled = false;
    const loadDetail = async () => {
      setLoadingCustomerCrm(true);
      try {
        const res = await fetchWithAuth(`/users/${customerId}`);
        if (!cancelled && res.ok) {
          const body = await res.json();
          setCustomerDetail(body.data?.user || null);
        }
      } catch {
        // Fallback to list data if detail fetch fails
      } finally {
        if (!cancelled) setLoadingCustomerCrm(false);
      }
    };

    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [isOpen, customerId]);

  const activeCustomer = useMemo(() => {
    if (customerDetail && customerDetail.id === customerId) return customerDetail;
    return customers.find((c) => c.id === customerId) || null;
  }, [customerDetail, customers, customerId]);

  const domains = useMemo(() => activeCustomer?.crmCustomer?.domains || [], [activeCustomer]);
  const subscriptions = useMemo(() => activeCustomer?.crmCustomer?.subscriptions || [], [activeCustomer]);
  const allServices = useMemo(() => activeCustomer?.crmCustomer?.services || [], [activeCustomer]);

  const selectedDomainObj = useMemo(
    () => domains.find((d: any) => String(d.crmDomainId) === domainId) || null,
    [domains, domainId]
  );

  const isOcsDomain = useMemo(() => {
    if (useCustomDomain || !selectedDomainObj) return false;
    const reg = (selectedDomainObj.registeredWith || "").trim().toUpperCase();
    return reg === "OCS" || reg === "OCS (RC)" || reg === "WINS" || reg === "WINDS";
  }, [useCustomDomain, selectedDomainObj]);

  const hasSubscriptions = subscriptions.length > 0;

  // Customer dropdown options
  const customerOptions: SearchableOption[] = useMemo(
    () =>
      customers.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: `${c.email}${c.crmCustomer?.companyName ? ` · ${c.crmCustomer.companyName}` : ""}${
          c.phoneNumber ? ` · ${c.phoneNumber}` : ""
        }`,
        badge: c.crmCustomer?.companyName ? "CRM" : undefined,
        badgeTone: "sky",
        keywords: `${c.name} ${c.email} ${c.phoneNumber || ""} ${c.crmCustomer?.companyName || ""} ${c.crmCustomerId || ""}`,
      })),
    [customers]
  );

  // Domain dropdown options
  const domainOptions: SearchableOption[] = useMemo(() => {
    const list: SearchableOption[] = domains.map((d: any) => {
      const reg = (d.registeredWith || "").trim().toUpperCase();
      const ocs = reg === "OCS" || reg === "OCS (RC)" || reg === "WINS" || reg === "WINDS";
      return {
        value: String(d.crmDomainId),
        label: d.domainName,
        sublabel: ocs ? "Registered with OCS" : d.registeredWith ? `Registrar: ${d.registeredWith}` : "External Domain",
        badge: ocs ? "OCS" : "External",
        badgeTone: ocs ? "sky" : "slate",
        keywords: `${d.domainName} ${d.registeredWith || ""}`,
      };
    });
    list.push({
      value: "__custom__",
      label: "Other / Enter Domain Manually",
      sublabel: "Specify a domain not listed in the customer's CRM",
      badge: "Manual",
      badgeTone: "amber",
    });
    return list;
  }, [domains]);

  // Subscription dropdown options — explicitly showing what each subscription contains!
  const subscriptionOptions: SearchableOption[] = useMemo(() => {
    const matchingSubs = affectedDomain
      ? [
          ...subscriptions.filter(
            (s: any) => (s.planName || "").trim().toLowerCase() === affectedDomain.trim().toLowerCase()
          ),
          ...subscriptions.filter(
            (s: any) => (s.planName || "").trim().toLowerCase() !== affectedDomain.trim().toLowerCase()
          ),
        ]
      : subscriptions;

    const opts: SearchableOption[] = matchingSubs.map((sub: any) => {
      const includedServices = Array.isArray(sub.services) ? sub.services : [];
      const serviceNames = includedServices
        .map((s: any) => s.serviceName || s.name)
        .filter(Boolean);
      const containsText =
        serviceNames.length > 0
          ? `Contains (${serviceNames.length}): ${serviceNames.join(", ")}`
          : "No individual services listed in this plan";
      const startStr = sub.startDate ? ` · Started ${new Date(sub.startDate).toLocaleDateString()}` : "";
      const isActive = (sub.status || "").toUpperCase() === "ACTIVE";

      return {
        value: String(sub.crmSubscriptionId),
        label: sub.planName || `Subscription #${sub.crmSubscriptionId}`,
        sublabel: `${containsText}${startStr}`,
        badge: sub.status ? String(sub.status).toUpperCase() : "PLAN",
        badgeTone: isActive ? "emerald" : "slate",
        keywords: `${sub.planName || ""} ${serviceNames.join(" ")} ${sub.status || ""}`,
      };
    });

    opts.push({
      value: "__general__",
      label: "General Support / No Specific Subscription",
      sublabel: "Not tied to a specific subscription package",
      badge: "General",
      badgeTone: "slate",
    });

    return opts;
  }, [subscriptions, affectedDomain]);

  const selectedSubscriptionObj = useMemo(
    () => subscriptions.find((s: any) => String(s.crmSubscriptionId) === subscriptionId) || null,
    [subscriptions, subscriptionId]
  );

  // Service dropdown options (from selected subscription, or all customer services)
  const serviceOptions: SearchableOption[] = useMemo(() => {
    const subServices = Array.isArray(selectedSubscriptionObj?.services)
      ? selectedSubscriptionObj.services
      : [];

    if (subServices.length > 0) {
      return subServices.map((s: any) => ({
        value: String(s.serviceId),
        label: s.serviceName || s.name || `Service #${s.serviceId}`,
        sublabel: s.SKU ? `SKU: ${s.SKU}` : `Included in ${selectedSubscriptionObj.planName}`,
        badge: "Included",
        badgeTone: "sky" as const,
        keywords: `${s.serviceName || ""} ${s.SKU || ""}`,
      }));
    }

    return allServices.map((s: any) => ({
      value: String(s.crmServiceId),
      label: s.name || s.serviceName || `Service #${s.crmServiceId}`,
      sublabel: s.domainName ? `Domain: ${s.domainName}` : undefined,
      badge: s.status || undefined,
      badgeTone: (s.status || "").toUpperCase() === "ACTIVE" ? ("emerald" as const) : ("slate" as const),
      keywords: `${s.name || ""} ${s.domainName || ""}`,
    }));
  }, [selectedSubscriptionObj, allServices]);

  const selectedServiceObj = useMemo(
    () => serviceOptions.find((s) => s.value === serviceId) || null,
    [serviceOptions, serviceId]
  );

  const categoryOptions: SearchableOption[] = useMemo(() => {
    const active = categories.filter((c) => c.isActive !== false);
    return [
      {
        value: "",
        label: "Other Services (Default)",
        sublabel: "General support inquiry",
      },
      ...active.map((c) => ({
        value: c.id,
        label: c.name,
      })),
    ];
  }, [categories]);

  const teamOptions: SearchableOption[] = useMemo(
    () => [
      {
        value: "",
        label: "Auto-route via rules",
        sublabel: "Automatically assign team based on category & priority",
      },
      ...teams.map((t) => ({
        value: t.id,
        label: t.name,
      })),
    ],
    [teams]
  );

  const agentOptions: SearchableOption[] = useMemo(
    () => [
      {
        value: "",
        label: "Auto-route via rules",
        sublabel: "Automatically assign agent based on routing rules",
      },
      ...agents.map((a) => ({
        value: a.id,
        label: a.name,
        badge: a.role,
        badgeTone: "violet" as const,
      })),
    ],
    [agents]
  );

  // Suggested KB articles based on title / category
  const suggestedKb = useMemo(() => {
    const q = title.trim().toLowerCase();
    return kbArticles
      .filter((a) => a.isPublished !== false)
      .filter((a) => {
        if (q.length >= 3) {
          return a.title.toLowerCase().includes(q);
        }
        if (categoryId && a.categoryId === categoryId) return true;
        return false;
      })
      .slice(0, 3);
  }, [kbArticles, title, categoryId]);

  const wizardSteps: Array<{ id: WizardStep; label: string }> = useMemo(() => {
    if (isOcsDomain || hasSubscriptions) {
      return [
        { id: "customer-domain", label: "Customer & Domain" },
        { id: "subscription", label: "Subscription & Service" },
        { id: "details", label: "Request Details" },
        { id: "review", label: "Routing & Review" },
      ];
    }
    return [
      { id: "customer-domain", label: "Customer & Domain" },
      { id: "details", label: "Request Details" },
      { id: "review", label: "Routing & Review" },
    ];
  }, [isOcsDomain, hasSubscriptions]);

  const currentStepIdx = wizardSteps.findIndex((s) => s.id === step);

  const handleNext = () => {
    setErrorMsg(null);
    if (step === "customer-domain") {
      if (!customerId) {
        setErrorMsg("Please select a customer first.");
        return;
      }
      if (isOcsDomain || hasSubscriptions) {
        setStep("subscription");
      } else {
        setStep("details");
      }
      return;
    }
    if (step === "subscription") {
      setStep("details");
      return;
    }
    if (step === "details") {
      if (title.trim().length < 3) {
        setErrorMsg("Subject must be at least 3 characters.");
        return;
      }
      if (description.trim().length < 10) {
        setErrorMsg("Description must be at least 10 characters.");
        return;
      }
      setStep("review");
    }
  };

  const handleBack = () => {
    setErrorMsg(null);
    if (step === "subscription") setStep("customer-domain");
    else if (step === "details") {
      setStep(isOcsDomain || hasSubscriptions ? "subscription" : "customer-domain");
    } else if (step === "review") setStep("details");
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!customerId) {
      setErrorMsg("Please select a customer.");
      return;
    }
    if (title.trim().length < 3 || description.trim().length < 10) {
      setErrorMsg("Please provide a valid subject and description.");
      return;
    }

    try {
      setSubmitting(true);
      const selectedCat = categories.find((c) => c.id === categoryId);
      const res = await fetchWithAuth("/tickets", {
        method: "POST",
        body: JSON.stringify({
          customerId,
          title: title.trim(),
          description: description.trim(),
          categoryId: categoryId || null,
          priority,
          teamId: teamId || null,
          agentId: agentId || null,
          affectedDomain: affectedDomain.trim() || null,
          issueCategory: selectedCat ? selectedCat.name : undefined,
          domainId: !useCustomDomain && domainId && domainId !== "__custom__" ? domainId : null,
          subscriptionId: subscriptionId && subscriptionId !== "__general__" ? subscriptionId : null,
          serviceId: serviceId || null,
        }),
      });

      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          body?.error?.details?.map((d: { message: string }) => d.message).join(" · ") ||
          body?.error?.message ||
          "Failed to create ticket.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      const createdTicket = body.data.ticket;

      if (files.length > 0) {
        for (const file of files) {
          const formData = new FormData();
          formData.append("file", file);
          const uploadRes = await fetchWithAuth(`/tickets/${createdTicket.id}/attachments`, {
            method: "POST",
            body: formData,
          });
          if (!uploadRes.ok) {
            toast.warning(`Ticket created, but attachment "${file.name}" failed to upload.`);
          }
        }
      }

      await onTicketCreated(createdTicket);
      toast.success(`Ticket created for ${activeCustomer?.name || "customer"}.`);
      onClose();
    } catch (err) {
      console.error("Admin create ticket error:", err);
      setErrorMsg("An unexpected error occurred while creating the ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-50 flex flex-col w-screen h-screen overflow-hidden ${
      isDark ? "bg-[#0B1120] text-slate-100" : "bg-slate-50 text-slate-900"
    }`}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.16 }}
        className="w-full h-full flex flex-col overflow-hidden"
      >
        {/* Header & Stepper */}
        <div className={`px-6 md:px-10 pt-5 pb-4 border-b shrink-0 ${
          isDark ? "bg-[#0F172A] border-white/[0.06]" : "bg-white border-slate-200"
        }`}>
          <div className="max-w-4xl mx-auto">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#38b1f7]/15 text-[#38b1f7] flex items-center justify-center shrink-0">
                <Ticket className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold tracking-tight">
                  Create Ticket on Behalf of Customer
                </h3>
                <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Follows the same customer intake flow with CRM domain, subscription &amp; service linking.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className={`p-1.5 rounded-lg transition-colors ${
                isDark ? "hover:bg-white/10 text-slate-400" : "hover:bg-slate-100 text-slate-500"
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step indicators */}
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${wizardSteps.length}, minmax(0, 1fr))` }}>
            {wizardSteps.map((s, idx) => {
              const isActive = idx === currentStepIdx;
              const isDone = idx < currentStepIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (isDone) setStep(s.id);
                  }}
                  disabled={!isDone}
                  className={`text-left group ${isDone ? "cursor-pointer" : "cursor-default"}`}
                >
                  <div
                    className={`h-1.5 rounded-full mb-1.5 transition-all ${
                      isDone
                        ? "bg-[#38b1f7]"
                        : isActive
                          ? "bg-[#38b1f7]/60"
                          : isDark
                            ? "bg-slate-800"
                            : "bg-slate-200"
                    }`}
                  />
                  <span
                    className={`text-[11px] font-semibold block truncate ${
                      isActive
                        ? "text-[#38b1f7]"
                        : isDone
                          ? isDark
                            ? "text-slate-300"
                            : "text-slate-700"
                          : isDark
                            ? "text-slate-500"
                            : "text-slate-400"
                    }`}
                  >
                    {idx + 1}. {s.label}
                  </span>
                </button>
              );
            })}
          </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 md:px-10 py-8">
          <div className="max-w-4xl mx-auto space-y-6">
          {errorMsg && (
            <div
              className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs ${
                isDark
                  ? "bg-red-950/30 border-red-500/30 text-red-300"
                  : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* STEP 1: CUSTOMER & DOMAIN */}
            {step === "customer-domain" && (
              <motion.div
                key="step-customer-domain"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-5"
              >
                <div className="space-y-2">
                  <label className={`block text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                    Select Customer <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    options={customerOptions}
                    value={customerId}
                    onChange={(val) => {
                      setCustomerId(val);
                      setDomainId("");
                      setAffectedDomain("");
                      setUseCustomDomain(false);
                      setSubscriptionId("");
                      setServiceId("");
                    }}
                    placeholder="Choose a customer..."
                    searchPlaceholder="Search by name, email, phone, or company..."
                    emptyText="No matching customers found"
                    isDark={isDark}
                    icon={<User className="w-4 h-4" />}
                  />
                  {activeCustomer && (
                    <div
                      className={`mt-2 p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                        isDark ? "bg-slate-900/50 border-white/[0.06]" : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{activeCustomer.name}</p>
                        <p className={`text-[11px] truncate ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                          {activeCustomer.email}
                          {activeCustomer.crmCustomer?.companyName
                            ? ` · ${activeCustomer.crmCustomer.companyName}`
                            : ""}
                        </p>
                      </div>
                      {loadingCustomerCrm ? (
                        <span className="flex items-center gap-1.5 text-[11px] text-[#38b1f7] shrink-0">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Syncing CRM...
                        </span>
                      ) : (
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-md font-medium shrink-0 ${
                            isDark ? "bg-white/5 text-slate-300" : "bg-white border border-slate-200 text-slate-600"
                          }`}
                        >
                          {domains.length} domain(s) · {subscriptions.length} subscription(s)
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {customerId && (
                  <div className="space-y-2">
                    <label className={`block text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                      Affected Domain (Optional)
                    </label>
                    <SearchableSelect
                      options={domainOptions}
                      value={useCustomDomain ? "__custom__" : domainId}
                      onChange={(val) => {
                        if (val === "__custom__") {
                          setUseCustomDomain(true);
                          setDomainId("");
                          setAffectedDomain("");
                          setSubscriptionId("");
                          setServiceId("");
                        } else if (!val) {
                          setUseCustomDomain(false);
                          setDomainId("");
                          setAffectedDomain("");
                          setSubscriptionId("");
                          setServiceId("");
                        } else {
                          setUseCustomDomain(false);
                          setDomainId(val);
                          const dom = domains.find((d: any) => String(d.crmDomainId) === val);
                          const dName = dom?.domainName || "";
                          setAffectedDomain(dName);
                          const matchingSub = subscriptions.find(
                            (s: any) => (s.planName || "").trim().toLowerCase() === dName.trim().toLowerCase()
                          );
                          setSubscriptionId(matchingSub ? String(matchingSub.crmSubscriptionId) : "");
                          setServiceId("");
                        }
                      }}
                      loading={loadingCustomerCrm}
                      placeholder="Select a customer domain or enter manually..."
                      searchPlaceholder="Search domains..."
                      isDark={isDark}
                      icon={<Globe className="w-4 h-4" />}
                    />

                    {useCustomDomain && (
                      <input
                        type="text"
                        value={affectedDomain}
                        onChange={(e) => setAffectedDomain(e.target.value)}
                        placeholder="Enter domain name (e.g. example.com)"
                        className={`admin-input ${isDark ? "admin-dark" : ""} w-full text-xs mt-2`}
                        style={{ height: 38 }}
                      />
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* STEP 2: SUBSCRIPTION & SERVICE */}
            {step === "subscription" && (
              <motion.div
                key="step-subscription"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-5"
              >
                <div className="space-y-2">
                  <label className={`block text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                    Subscription Plan
                  </label>
                  <p className={`text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                    Each subscription displays the services included inside it.
                  </p>
                  <SearchableSelect
                    options={subscriptionOptions}
                    value={subscriptionId}
                    onChange={(val) => {
                      setSubscriptionId(val);
                      setServiceId("");
                    }}
                    placeholder="Select a subscription plan..."
                    searchPlaceholder="Search by plan name or included service..."
                    isDark={isDark}
                    icon={<CreditCard className="w-4 h-4" />}
                  />
                </div>

                {/* Show contained services preview card when a subscription is selected */}
                {selectedSubscriptionObj && (
                  <div
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      isDark ? "bg-slate-900/50 border-white/[0.06]" : "bg-sky-50/50 border-sky-200/80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{selectedSubscriptionObj.planName}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 uppercase">
                        {selectedSubscriptionObj.status}
                      </span>
                    </div>
                    <p className={`text-[11px] font-semibold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                      Included Services in this Subscription:
                    </p>
                    {Array.isArray(selectedSubscriptionObj.services) && selectedSubscriptionObj.services.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedSubscriptionObj.services.map((svc: any) => {
                          const isPicked = serviceId === String(svc.serviceId);
                          return (
                            <button
                              key={svc.serviceId}
                              type="button"
                              onClick={() => setServiceId(isPicked ? "" : String(svc.serviceId))}
                              className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1.5 ${
                                isPicked
                                  ? "bg-[#38b1f7] border-[#38b1f7] text-white font-semibold"
                                  : isDark
                                    ? "bg-slate-800/80 border-white/10 text-slate-200 hover:border-[#38b1f7]/50"
                                    : "bg-white border-slate-200 text-slate-700 hover:border-[#38b1f7]"
                              }`}
                            >
                              <Server className="w-3 h-3" />
                              <span>{svc.serviceName || svc.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className={`text-xs italic ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                        No individual services listed under this subscription.
                      </p>
                    )}
                  </div>
                )}

                {serviceOptions.length > 0 && (
                  <div className="space-y-2">
                    <label className={`block text-xs font-semibold ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                      Specific Service (Optional)
                    </label>
                    <SearchableSelect
                      options={serviceOptions}
                      value={serviceId}
                      onChange={setServiceId}
                      placeholder="Select a specific service..."
                      searchPlaceholder="Search services..."
                      isDark={isDark}
                      icon={<Server className="w-4 h-4" />}
                    />
                  </div>
                )}
              </motion.div>
            )}

            {/* STEP 3: REQUEST DETAILS */}
            {step === "details" && (
              <motion.div
                key="step-details"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Brief summary of the customer's issue (min 3 characters)"
                    className={`admin-input ${isDark ? "admin-dark" : ""} w-full text-xs`}
                    style={{ height: 38 }}
                  />
                </div>

                {/* Inline KB suggestions matching customer flow */}
                {suggestedKb.length > 0 && (
                  <div
                    className={`p-3 rounded-xl border space-y-1.5 ${
                      isDark ? "bg-amber-950/20 border-amber-500/20" : "bg-amber-50/70 border-amber-200"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Related Knowledge Base Articles</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {suggestedKb.map((art) => (
                        <a
                          key={art.id}
                          href={art.slug ? `/kb/p/${art.slug}` : `/admin/dashboard/kb/${art.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`text-[11px] px-2 py-1 rounded-md border underline-offset-2 hover:underline ${
                            isDark
                              ? "bg-slate-900/60 border-white/10 text-slate-200"
                              : "bg-white border-amber-200 text-slate-700"
                          }`}
                        >
                          {art.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                    Category
                  </label>
                  <SearchableSelect
                    options={categoryOptions}
                    value={categoryId}
                    onChange={setCategoryId}
                    placeholder="Select category..."
                    searchPlaceholder="Search categories..."
                    isDark={isDark}
                    clearable={false}
                    icon={<Layers className="w-4 h-4" />}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                    Priority
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PRIORITY_OPTIONS.map((p) => {
                      const active = priority === p.value;
                      return (
                        <button
                          key={p.value}
                          type="button"
                          onClick={() => setPriority(p.value)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            active
                              ? p.activeClass
                              : isDark
                                ? "bg-slate-900/40 border-white/[0.06] text-slate-400 hover:border-white/15"
                                : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <p className="text-xs font-bold">{p.label}</p>
                          <p className="text-[10px] opacity-80">{p.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the issue in detail (min 10 characters)..."
                    className={`admin-input ${isDark ? "admin-dark" : ""} w-full text-xs py-2.5`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                    Attachments (Optional)
                  </label>
                  <label
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed cursor-pointer text-xs ${
                      isDark
                        ? "border-white/15 hover:border-[#38b1f7]/50 text-slate-300"
                        : "border-slate-300 hover:border-[#38b1f7] text-slate-600"
                    }`}
                  >
                    <Paperclip className="w-4 h-4 text-[#38b1f7]" />
                    <span>Click to attach screenshots or logs</span>
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const picked = e.target.files ? Array.from(e.target.files) : [];
                        if (picked.length > 0) setFiles((prev) => [...prev, ...picked]);
                      }}
                    />
                  </label>
                  {files.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {files.map((f, idx) => (
                        <span
                          key={`${f.name}-${idx}`}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border ${
                            isDark ? "bg-slate-800 border-white/10 text-slate-200" : "bg-slate-100 border-slate-200 text-slate-700"
                          }`}
                        >
                          <span className="truncate max-w-[180px]">{f.name}</span>
                          <button
                            type="button"
                            onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* STEP 4: ROUTING & REVIEW */}
            {step === "review" && (
              <motion.div
                key="step-review"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-semibold mb-1.5 ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                      Assign Team (Optional)
                    </label>
                    <SearchableSelect
                      options={teamOptions}
                      value={teamId}
                      onChange={setTeamId}
                      placeholder="Auto-route via rules"
                      searchPlaceholder="Search teams..."
                      isDark={isDark}
                      clearable={false}
                      icon={<Users className="w-4 h-4" />}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1.5 ${isDark ? "text-slate-200" : "text-slate-700"}`}>
                      Assign Agent (Optional)
                    </label>
                    <SearchableSelect
                      options={agentOptions}
                      value={agentId}
                      onChange={setAgentId}
                      placeholder="Auto-route via rules"
                      searchPlaceholder="Search agents..."
                      isDark={isDark}
                      clearable={false}
                      icon={<UserCheck className="w-4 h-4" />}
                    />
                  </div>
                </div>

                {/* Review Summary */}
                <div
                  className={`p-4 rounded-xl border space-y-3 text-xs ${
                    isDark ? "bg-slate-900/50 border-white/[0.06]" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-[#38b1f7]" />
                    <span>Ticket Summary</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className={`block text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Customer</span>
                      <span className="font-semibold">
                        {activeCustomer?.name} ({activeCustomer?.email})
                      </span>
                    </div>
                    <div>
                      <span className={`block text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Affected Domain</span>
                      <span className="font-semibold">{affectedDomain || "None specified"}</span>
                    </div>
                    <div>
                      <span className={`block text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Subscription</span>
                      <span className="font-semibold">
                        {selectedSubscriptionObj ? selectedSubscriptionObj.planName : "General Support"}
                      </span>
                    </div>
                    <div>
                      <span className={`block text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Service</span>
                      <span className="font-semibold">{selectedServiceObj?.label || "None specified"}</span>
                    </div>
                    <div>
                      <span className={`block text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Category &amp; Priority</span>
                      <span className="font-semibold">
                        {categories.find((c) => c.id === categoryId)?.name || "Other Services"} · {priority}
                      </span>
                    </div>
                    <div>
                      <span className={`block text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Attachments</span>
                      <span className="font-semibold">{files.length} file(s)</span>
                    </div>
                  </div>
                  <div className={`pt-2 border-t ${isDark ? "border-white/[0.06]" : "border-slate-200"}`}>
                    <span className={`block text-[11px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>Subject</span>
                    <p className="font-semibold mt-0.5">{title}</p>
                    <span className={`block text-[11px] mt-2 ${isDark ? "text-slate-400" : "text-slate-500"}`}>Description</span>
                    <p className={`mt-0.5 whitespace-pre-wrap line-clamp-4 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                      {description}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          </div>
        </div>

        {/* Footer */}
        <div className={`px-6 md:px-10 py-4 border-t shrink-0 ${
          isDark ? "bg-[#0F172A] border-white/[0.06]" : "bg-white border-slate-200"
        }`}>
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div>
            {step !== "customer-domain" ? (
              <button
                type="button"
                onClick={handleBack}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 ${
                  isDark ? "bg-white/5 hover:bg-white/10 text-slate-300" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium ${
                  isDark ? "bg-white/5 hover:bg-white/10 text-slate-300" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                }`}
              >
                Cancel
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step !== "review" ? (
              <button
                type="button"
                onClick={handleNext}
                className="admin-btn-primary px-4 py-2 text-xs flex items-center gap-1.5"
              >
                Continue
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="admin-btn-primary px-5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Creating Ticket...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Create Ticket
                  </>
                )}
              </button>
            )}
          </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
