// Ilustrasi panel kiri halaman masuk/daftar di laptop: rak titipan dan nota setoran,
// mengikuti hero di prototipe. Angkanya contoh PRD (20 bungkus x Rp9.600 = Rp192.000).
export function IlustrasiRak() {
  const terisi = 8;
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <div className="w-[78%] rounded-3xl bg-white p-5 shadow-angkat">
        <p className="text-[13px] font-bold text-terra-700">Rak titipan</p>
        <p className="mt-0.5 text-lg font-bold">Keripik Tempe</p>
        <p className="text-[13px] text-redup">Kedai Kopi Sore Teduh</p>
        <div className="mt-4 grid gap-2.5 rounded-xl bg-krem p-3">
          {[0, 1, 2].map((baris) => (
            <div key={baris}>
              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: 10 }, (_, i) => (
                  <span
                    key={i}
                    className={
                      baris === 0 && i < terisi
                        ? "aspect-[3/4] rounded-[4px_4px_2px_2px] border-[1.5px] border-tinta bg-matahari"
                        : "aspect-[3/4] rounded-[4px_4px_2px_2px] border-[1.5px] border-dashed border-teal-600/50"
                    }
                  />
                ))}
              </div>
              <div className="mt-1 h-1.5 rounded-sm bg-kayu" />
            </div>
          ))}
        </div>
        <p className="mt-3 text-right text-sm text-redup">
          <span className="text-base font-extrabold text-tinta">{terisi}</span> sisa di rak
        </p>
      </div>

      <div className="absolute right-0 -bottom-10 w-[58%] rounded-2xl bg-white p-4 shadow-angkat">
        <p className="text-[13px] text-redup">Nota kunjungan</p>
        <p className="font-bold">NT-0087</p>
        <dl className="mt-2 grid gap-1.5 border-t border-garis pt-2 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-redup">Terjual</dt>
            <dd className="font-semibold">20 bungkus</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-redup">UMKM terima</dt>
            <dd className="font-semibold">Rp9.600</dd>
          </div>
        </dl>
        <p className="mt-2 border-t-2 border-tinta pt-1.5 text-[13px] text-redup">Total setoran</p>
        <p className="text-2xl font-extrabold tabular-nums">Rp192.000</p>
      </div>
    </div>
  );
}
