"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Card from "../../../../../components/ui/card";
import Button from "../../../../../components/ui/button";
import { formatCurrencyIDR } from "../../../../../lib/utils";
import { prefetchJson, setDashboardCache, useCachedJson } from "../../../../../components/dashboard/data-cache";
import { SkeletonTable } from "../../../../../components/ui/skeletons";
import { EditErrorState } from "../../../../../components/dashboard/edit-resource";
import { cn } from "../../../../../lib/utils";

const DeleteButton = dynamic(() => import("../../../../../components/forms/delete-button"), {
  ssr: false,
  loading: () => <span className="inline-block h-9 w-20 rounded-xl bg-slate-100" aria-hidden="true" />
});

type CarRow = {
  id: number;
  name: string;
  brand: string;
  model: string;
  year: number;
  priceOtr: number;
  transmission: "MANUAL" | "AUTOMATIC" | null;
  isAvailable: boolean;
};

type StatsResponse = {
  plan:
  | {
    maxCars: number;
  }
  | null;
};

type DashboardInitialCarsResponse = {
  ok: boolean;
  data?: { me: { id: number | null; role: string | null; salesId: number | null }; stats: StatsResponse; cars: CarRow[] | null };
  error?: { code: string; message: string };
};

function CarsPageClientLegacy() {
  const router = useRouter();
  const {
    data: cars,
    error: carsError,
    isLoading: carsLoading,
    refetch: refetchCars
  } = useCachedJson<CarRow[]>("dash:cars:list", "/api/cars", { staleTimeMs: 30_000 });
  const { data: stats } = useCachedJson<StatsResponse>("dash:stats", "/api/dashboard/stats", { staleTimeMs: 60_000 });

  const reachedLimit =
    Boolean(stats?.plan?.maxCars) && Array.isArray(cars) ? cars.length >= (stats!.plan!.maxCars as number) : false;

  const onPrefetchEdit = (id: number) => {
    router.prefetch(`/dashboard/cars/${id}`);
    void prefetchJson(`dash:car:${id}`, `/api/cars/${id}`);
  };

  const editButtonClass = cn(
    "inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--m360-primary)]",
    "bg-slate-100 text-slate-800 hover:bg-slate-200"
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Katalog Mobil</h1>
          <p className="text-sm text-slate-600">Kelola stok mobil beserta harga OTR.</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {cars ? (
            <Link href="/dashboard/cars/new">
              <Button disabled={reachedLimit}>Tambah Mobil</Button>
            </Link>
          ) : (
            <div className="h-10 w-28 rounded-xl bg-slate-100" aria-hidden="true" />
          )}
          {cars && reachedLimit && (
            <p className="text-xs text-red-600">Kuota mobil Anda sudah mencapai batas paket.</p>
          )}
        </div>
      </div>

      <Card className="overflow-x-auto">
        {carsLoading ? (
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-32" },
              { key: "brand", widthClass: "w-28" },
              { key: "year", widthClass: "w-16" },
              { key: "price", widthClass: "w-20" },
              { key: "trans", widthClass: "w-20" },
              { key: "status", widthClass: "w-20" },
              { key: "action", widthClass: "w-16", align: "right" }
            ]}
            rows={8}
          />
        ) : carsError ? (
          <EditErrorState title="Gagal memuat katalog mobil" error={carsError} onRetry={refetchCars} />
        ) : !cars ? (
          <EditErrorState title="Gagal memuat katalog mobil" error={"Data tidak tersedia."} onRetry={refetchCars} />
        ) : cars.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada mobil ditambahkan.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2 w-10">No</th>
                <th className="px-3 py-2">Nama Mobil</th>
                <th className="px-3 py-2">Brand</th>
                <th className="px-3 py-2">Tahun</th>
                <th className="px-3 py-2">Harga OTR</th>
                <th className="px-3 py-2">Transmisi</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {cars.map((car, index) => (
                <tr key={car.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 text-slate-500 w-10">{index + 1}</td>
                  <td className="px-3 py-2 font-medium text-slate-900">{car.name}</td>
                  <td className="px-3 py-2 text-slate-700">
                    {car.brand} / {car.model}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{car.year}</td>
                  <td className="px-3 py-2 font-semibold text-slate-700">{formatCurrencyIDR(car.priceOtr)}</td>
                  <td className="px-3 py-2 text-slate-700">
                    {car.transmission ? (car.transmission === "MANUAL" ? "Manual" : "Automatic") : "-"}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{car.isAvailable ? "Tersedia" : "Tidak tersedia"}</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <Link
                      href={`/dashboard/cars/${car.id}`}
                      className={editButtonClass}
                      onPointerDown={() => onPrefetchEdit(car.id)}
                      onTouchStart={() => onPrefetchEdit(car.id)}
                    >
                      Edit
                    </Link>
                    <DeleteButton url={`/api/cars/${car.id}`} label="Hapus" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

export default function CarsPageClient() {
  const router = useRouter();
  const {
    data: initial,
    error: initialError,
    isLoading: initialLoading,
    refetch: refetchInitial
  } = useCachedJson<DashboardInitialCarsResponse>("dash:init:cars", "/api/dashboard/initial?page=cars", { staleTimeMs: 300_000 });

  useEffect(() => {
    if (!initial?.ok) return;
    if (!initial.data?.stats) return;
    setDashboardCache("dash:stats", initial.data.stats);
    if (Array.isArray(initial.data.cars)) setDashboardCache("dash:cars:list", initial.data.cars);
  }, [initial]);

  if (initialLoading) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Katalog Mobil</h1>
            <p className="text-sm text-slate-600">Kelola stok mobil beserta harga OTR.</p>
          </div>
          <div className="h-10 w-28 rounded-xl bg-slate-100" aria-hidden="true" />
        </div>
        <Card className="overflow-x-auto">
          <SkeletonTable
            columns={[
              { key: "name", widthClass: "w-32" },
              { key: "brand", widthClass: "w-28" },
              { key: "year", widthClass: "w-16" },
              { key: "price", widthClass: "w-20" },
              { key: "trans", widthClass: "w-20" },
              { key: "status", widthClass: "w-20" },
              { key: "action", widthClass: "w-16", align: "right" }
            ]}
            rows={8}
          />
        </Card>
      </div>
    );
  }

  if (initialError) return <CarsPageClientLegacy />;
  if (!initial?.ok) return <CarsPageClientLegacy />;
  if (!initial.data || !Array.isArray(initial.data.cars)) return <EditErrorState title="Gagal memuat katalog mobil" error={"Data tidak tersedia."} onRetry={refetchInitial} />;

  const cars = initial.data.cars;
  const stats = initial.data.stats;

  const reachedLimit = Boolean(stats?.plan?.maxCars) ? cars.length >= (stats!.plan!.maxCars as number) : false;

  const onPrefetchEdit = (id: number) => {
    router.prefetch(`/dashboard/cars/${id}`);
    void prefetchJson(`dash:car:${id}`, `/api/cars/${id}`);
  };

  const editButtonClass = cn(
    "inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--m360-primary)]",
    "bg-slate-100 text-slate-800 hover:bg-slate-200"
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Katalog Mobil</h1>
          <p className="text-sm text-slate-600">Kelola stok mobil beserta harga OTR.</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Link href="/dashboard/cars/new">
            <Button disabled={reachedLimit}>Tambah Mobil</Button>
          </Link>
          {reachedLimit && <p className="text-xs text-red-600">Kuota mobil Anda sudah mencapai batas paket.</p>}
        </div>
      </div>

      <Card className="overflow-x-auto">
        {cars.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada mobil ditambahkan.</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-slate-600">
                <th className="px-3 py-2 w-10">No</th>
                <th className="px-3 py-2">Nama Mobil</th>
                <th className="px-3 py-2">Brand</th>
                <th className="px-3 py-2">Tahun</th>
                <th className="px-3 py-2">Harga OTR</th>
                <th className="px-3 py-2">Transmisi</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {cars.map((car, index) => (
                <tr key={car.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 text-slate-500 w-10">{index + 1}</td>
                  <td className="px-3 py-2 font-medium text-slate-900">{car.name}</td>
                  <td className="px-3 py-2 text-slate-700">
                    {car.brand} / {car.model}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{car.year}</td>
                  <td className="px-3 py-2 font-semibold text-slate-700">{formatCurrencyIDR(car.priceOtr)}</td>
                  <td className="px-3 py-2 text-slate-700">
                    {car.transmission ? (car.transmission === "MANUAL" ? "Manual" : "Automatic") : "-"}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{car.isAvailable ? "Tersedia" : "Tidak tersedia"}</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <Link
                      href={`/dashboard/cars/${car.id}`}
                      className={editButtonClass}
                      onPointerDown={() => onPrefetchEdit(car.id)}
                      onTouchStart={() => onPrefetchEdit(car.id)}
                    >
                      Edit
                    </Link>
                    <DeleteButton url={`/api/cars/${car.id}`} label="Hapus" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
