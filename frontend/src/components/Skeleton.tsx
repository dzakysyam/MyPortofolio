// Kerangka halaman selagi konten dimuat
export default function Skeleton() {
  return (
    <div className="wrap skeleton" role="status" aria-label="Memuat">
      <div className="bone bar" />
      <div className="columns">
        <div>
          {['40%', '85%', '60%', '90%', '70%', '30%'].map((w, i) => (
            <div className={'bone' + (i > 0 && i < 4 ? ' tall' : '')} style={{ width: w }} key={i} />
          ))}
        </div>
        <div className="bone card" />
      </div>
    </div>
  )
}
