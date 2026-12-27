
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useParams,
  useNavigate,
  Navigate
} from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import './style.css'

// ======================================
// API HELPER
// ======================================



 // ======================================
 // API HELPER
 // ======================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'https://cine-reserve-backend-v45r.onrender.com';

async function api(url, options = {}) {
  const res = await fetch(`${API_BASE_URL}/api${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      data?.detail ||
      data?.message ||
      data?.error ||
      `Request failed with status ${res.status}`;

    throw Object.assign(new Error(message), {
      status: res.status,
      response: data
    });
  }

  // A page load (GET) must return JSON
  if (data === null && !options.method) {
    throw new Error('Invalid response from server. Check the API address.');
  }

  return data ?? {};
}

// ======================================
// BOOKING ID HELPER
// ======================================

function getBookingId(booking) {
  if (!booking) return null

  const value =
    booking.id ??
    booking.bookingId ??
    booking.booking_id

  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ''
  ) {
    return null
  }

  return String(value).trim()
}

// ======================================
// PROTECTED ROUTE
// ======================================

function ProtectedRoute({ user, children }) {
  return user ? children : <Navigate to="/login" replace />
}

// ======================================
// LOGIN PAGE
// ======================================

function Login({ user, setUser }) {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) navigate('/')
  }, [user, navigate])

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setBusy(true)

    try {
      const result = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      })

      const loggedInUser = {
        id: result.id,
        name: result.name,
        email: result.email
      }

      localStorage.setItem(
        'cinemaUser',
        JSON.stringify(loggedInUser)
      )

      setUser(loggedInUser)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-logo">
          CINE<span>RESERVE</span>
        </div>

        <div className="auth-icon">◉</div>
        <h1>Welcome Back</h1>

        <p className="auth-subtitle">
          Sign in to continue your movie experience.
        </p>

        <form onSubmit={handleLogin}>
          <label>Email address</label>

          <input
            type="email"
            placeholder="Enter your email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
          />

          <label>Password</label>

          <input
            type="password"
            placeholder="Enter your password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
          />

          {error && <p className="error">{error}</p>}

          <button className="btn auth-submit" disabled={busy}>
            {busy ? 'Signing in...' : 'Login to your account'}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Create account</Link>
        </p>
      </div>
    </div>
  )
}

// ======================================
// REGISTER PAGE
// ======================================

function Register() {
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleRegister(e) {
    e.preventDefault()
    setError('')
    setBusy(true)

    try {
      await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password })
      })

      navigate('/login', {
        state: { registered: true }
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-logo">
          CINE<span>RESERVE</span>
        </div>

        <div className="auth-icon">✦</div>
        <h1>Create Account</h1>

        <p className="auth-subtitle">
          Join us and book your favourite movies.
        </p>

        <form onSubmit={handleRegister}>
          <label>Full name</label>

          <input
            required
            maxLength="100"
            placeholder="Enter your full name"
            value={name}
            onChange={e => setName(e.target.value)}
          />

          <label>Email address</label>

          <input
            required
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
          />

          <label>Password</label>

          <input
            required
            minLength="8"
            type="password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />

          {error && <p className="error">{error}</p>}

          <button className="btn auth-submit" disabled={busy}>
            {busy ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="auth-footer">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  )
}

// ======================================
// MOVIE POSTER
// ======================================

function MoviePoster({ movie }) {
  const [imageError, setImageError] = useState(false)

  const poster = movie.posterUrl || movie.poster_url

  if (!poster || imageError) {
    return (
      <div className="poster-placeholder">
        <span>▶</span>
        <strong>{movie.title}</strong>
        <small>CINEMA RESERVE</small>
      </div>
    )
  }

  return (
    <img
      className="movie-poster"
      src={poster}
      alt={movie.title + ' poster'}
      onError={() => setImageError(true)}
    />
  )
}

// ======================================
// MOVIE SELECTION PAGE
// ======================================

function Movies() {
  const [movies, setMovies] = useState([])
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    api('/movies')
      .then(setMovies)
      .catch(e => setError(e.message))
  }, [])

  const filteredMovies = movies.filter(movie =>
    movie.title.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="dashboard">
      <section className="hero-section">
        <div>
          <span className="eyebrow">YOUR MOVIE EXPERIENCE</span>

          <h1>
            Find your next <span>favourite</span> movie.
          </h1>

          <p>
            Discover movies, choose your seats and enjoy the show.
          </p>
        </div>

        <div className="hero-symbol">▶</div>
      </section>

      <section className="movie-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">NOW PLAYING</span>
            <h2>Movies on screen</h2>
          </div>

          <input
            className="search-input"
            placeholder="Search movies..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {error && <p className="error">{error}</p>}

        {!error && movies.length === 0 && (
          <p className="muted">Loading movies...</p>
        )}

        {filteredMovies.length === 0 && movies.length > 0 && (
          <p className="muted">No movies found.</p>
        )}

        <div className="movie-grid">
          {filteredMovies.map(movie => (
            <article className="movie-card" key={movie.id}>
              <div className="poster-wrap">
                <MoviePoster movie={movie} />
                <span className="poster-tag">CINEMA</span>
              </div>

              <div className="movie-info">
                <h3>{movie.title}</h3>

                <p className="movie-time">
                  <span>◷</span> {movie.showTime}
                </p>

                <div className="movie-meta">
                  <span>Movie screening</span>
                  <span>₹150 / seat</span>
                </div>

                {movie.started ? (
                  <button className="btn full-btn" disabled>
                    Show started
                  </button>
                ) : (
                  <Link
                    className="btn full-btn"
                    to={`/movies/${movie.id}`}
                  >
                    Book tickets <span>→</span>
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

// ======================================
// SEAT SELECTION PAGE
// ======================================

function Seats({ user }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const store = 'pending-' + id

  const [saved] = useState(() => {
    try {
      const previous = JSON.parse(
        sessionStorage.getItem(store) || '{}'
      )

      return previous.email === user.email ? previous : {}
    } catch {
      return {}
    }
  })

  const [seats, setSeats] = useState([])
  const [picked, setPicked] = useState(saved.seats || [])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () =>
    api(`/movies/${id}/seats`).then(data => {
      setSeats(data)
      return data
    })

  useEffect(() => {
    load().catch(e => setError(e.message))
  }, [id])

  function toggle(seat) {
    setError('')

    if (picked.includes(seat)) {
      setPicked(picked.filter(s => s !== seat))
    } else if (picked.length < 6) {
      setPicked([...picked, seat])
    } else {
      setError('You can book up to 6 seats at a time.')
    }
  }

  const subtotal = picked.length * 150
  const discount = picked.length >= 4 ? subtotal * 0.15 : 0
  const total = subtotal - discount

  async function book(e) {
    e.preventDefault()

    if (picked.length === 0) {
      setError('Please select at least one seat.')
      return
    }

    setBusy(true)
    setError('')

    let previous = {}

    try {
      previous = JSON.parse(
        sessionStorage.getItem(store) || '{}'
      )
    } catch {
      previous = {}
    }

    const sameRequest =
      previous.name === user.name &&
      previous.email === user.email &&
      JSON.stringify(previous.seats) === JSON.stringify(picked)

    const requestKey =
      (sameRequest && previous.requestKey) ||
      Date.now() + '-' + Math.random().toString(36).slice(2)

    const body = {
      movieId: Number(id),
      name: user.name,
      email: user.email,
      seats: picked,
      requestKey
    }

    sessionStorage.setItem(store, JSON.stringify(body))

    try {
      const booking = await api('/bookings', {
        method: 'POST',
        body: JSON.stringify(body)
      })

      console.log('BOOKING RESPONSE:', booking)

      // Supports IDs such as BK16 and numeric IDs.
      const bookingId = getBookingId(booking)

      if (!bookingId) {
        throw new Error(
          'Booking was created, but the server did not return a valid booking ID. Response: ' +
          JSON.stringify(booking)
        )
      }

      sessionStorage.removeItem(store)

      navigate('/payment/' + encodeURIComponent(bookingId))
    } catch (err) {
      setError(err.message)

      if (err.status && err.status < 500) {
        sessionStorage.removeItem(store)

        try {
          const fresh = await load()

          setPicked(current =>
            current.filter(seat =>
              fresh.some(s =>
                s.seatNo === seat && s.status === 'AVAILABLE'
              )
            )
          )
        } catch {
          // Keep the original error visible.
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const rows = [
    ...new Set(seats.map(s => s.seatNo.charAt(0)))
  ].sort()

  return (
    <div className="booking-layout">
      <section className="seat-panel">
        <div className="page-heading">
          <span className="eyebrow">SELECT YOUR EXPERIENCE</span>
          <h1>Choose your seats</h1>
          <p>Select your preferred seats from the layout below.</p>
        </div>

        <div className="cinema-screen">
          <div className="screen-curve" />
          <span>SCREEN</span>
        </div>

        <div className="seat-legend">
          <span>
            <i className="legend-seat available-seat" /> Available
          </span>

          <span>
            <i className="legend-seat selected-seat" /> Selected
          </span>

          <span>
            <i className="legend-seat booked-seat" /> Booked
          </span>
        </div>

        {seats.length === 0 && !error && (
          <p className="muted">Loading seats...</p>
        )}

        <div className="seat-rows">
          {rows.map(row => (
            <div className="seat-row" key={row}>
              <strong className="row-label">{row}</strong>

              <div className="seat-items">
                {seats
                  .filter(s => s.seatNo.charAt(0) === row)
                  .sort((a, b) =>
                    a.seatNo.localeCompare(
                      b.seatNo,
                      undefined,
                      { numeric: true }
                    )
                  )
                  .map(seat => {
                    const isSelected = picked.includes(seat.seatNo)
                    const isBooked = seat.status !== 'AVAILABLE'

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        className={
                          'seat-button ' +
                          (isSelected
                            ? 'seat-selected'
                            : isBooked
                              ? 'seat-booked'
                              : 'seat-available')
                        }
                        disabled={busy || (isBooked && !isSelected)}
                        onClick={() => toggle(seat.seatNo)}
                        title={seat.seatNo + ' - ' + seat.status}
                      >
                        {seat.seatNo}
                      </button>
                    )
                  })}
              </div>

              <strong className="row-label">{row}</strong>
            </div>
          ))}
        </div>

        <p className="seat-note">
          Maximum 6 seats per booking.
        </p>

        {error && <p className="error">{error}</p>}
      </section>

      <aside className="summary-panel">
        <span className="eyebrow">YOUR ORDER</span>
        <h2>Booking summary</h2>

        <div className="summary-user">
          <div className="user-avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
        </div>

        <div className="summary-line">
          <span>Selected seats</span>
          <strong>{picked.length}</strong>
        </div>

        <div className="selected-seat-list">
          {picked.length
            ? picked.join(', ')
            : 'No seats selected'}
        </div>

        <div className="summary-line">
          <span>Ticket price</span>
          <strong>₹150 × {picked.length}</strong>
        </div>

        <div className="summary-line">
          <span>Subtotal</span>
          <strong>₹{subtotal.toFixed(2)}</strong>
        </div>

        <div className="summary-line discount-line">
          <span>Discount</span>
          <strong>- ₹{discount.toFixed(2)}</strong>
        </div>

        {picked.length >= 4 && (
          <p className="discount-note">
            15% discount applied for 4 or more seats.
          </p>
        )}

        <div className="summary-total">
          <span>Total amount</span>
          <strong>₹{total.toFixed(2)}</strong>
        </div>

        <button
          className="btn confirm-btn"
          onClick={book}
          disabled={busy || picked.length === 0}
        >
          {busy ? 'Processing...' : 'Continue to payment →'}
        </button>

        <p className="secure-note">
          Your booking details will be saved.
        </p>
      </aside>
    </div>
  )
}

// ======================================
// BOOKING TICKET DETAILS
// ======================================

function Ticket({ b }) {
  const rows = [
    ['Booking ID', getBookingId(b)],
    ['User', b.userName],
    ['Movie', b.movie],
    ['Show time', b.showTime],
    [
      'Seats',
      Array.isArray(b.seats) ? b.seats.join(', ') : b.seats
    ],
    ['Booked on', b.bookedAt],
    ['Ticket price', '₹' + b.subtotal],
    ['Discount', '₹' + b.discount],
    ['Final amount', '₹' + b.total],
    ['Status', b.status]
  ]

  return (
    <table className="ticket-table">
      <tbody>
        {rows.map(([key, value]) => (
          <tr key={key}>
            <th>{key}</th>
            <td>{value ?? '-'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ======================================
// PAYMENT PAGE
// ======================================

function Payment() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [booking, setBooking] = useState(null)
  const [method, setMethod] = useState('UPI')
  const [transactionId, setTransactionId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Keep BK16 as a string.
  const bookingId = String(id || '').trim()

  useEffect(() => {
    if (!bookingId) {
      setError('Invalid booking ID in payment URL.')
      return
    }

    setBooking(null)
    setError('')

    api('/bookings/' + encodeURIComponent(bookingId))
      .then(data => {
        console.log('BOOKING DETAILS:', data)
        setBooking(data)
      })
      .catch(e => setError(e.message))
  }, [bookingId])

  function getBookingAmount() {
    if (!booking) return 0

    const amount =
      booking.total ??
      booking.totalAmount ??
      booking.amount ??
      (
        Number(booking.subtotal || 0) -
        Number(booking.discount || 0)
      )

    return Number(amount)
  }

  async function createPayment() {
    setError('')

    if (!bookingId) {
      setError('Invalid booking ID: ' + id)
      return
    }

    if (!booking || getBookingId(booking) !== bookingId) {
      setError('Booking details do not match the payment URL.')
      return
    }

    const amount = getBookingAmount()

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Invalid booking amount. Please check booking details.')
      console.log('INVALID BOOKING AMOUNT:', booking)
      return
    }

    setBusy(true)

    const paymentData = {
      bookingId: bookingId,
      amount: amount,
      paymentMethod: method
    }

    console.log('PAYMENT DATA:', paymentData)

    try {
      const result = await api('/payments/create', {
        method: 'POST',
        body: JSON.stringify(paymentData)
      })

      console.log('PAYMENT RESULT:', result)

      if (!result.transactionId) {
        throw new Error(
          'No transaction ID was returned by the server.'
        )
      }

      setTransactionId(result.transactionId)
    } catch (err) {
      console.error('PAYMENT ERROR:', err)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function completePayment() {
    if (!transactionId) {
      setError('Please create a payment first.')
      return
    }

    setError('')
    setBusy(true)

    try {
      const result = await api(
        `/payments/${encodeURIComponent(transactionId)}/simulate`,
        {
          method: 'POST',
          body: JSON.stringify({ result: 'SUCCESS' })
        }
      )

      console.log('PAYMENT COMPLETED:', result)

      navigate('/booking/' + encodeURIComponent(bookingId))
    } catch (err) {
      console.error('PAYMENT COMPLETION ERROR:', err)
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!booking) {
    return (
      <p className="loading-message">
        {error || 'Loading booking details...'}
      </p>
    )
  }

  const amount = getBookingAmount()

  return (
    <div className="confirmation-page">
      <div className="success-heading">
        <span className="eyebrow">DEMO CHECKOUT</span>
        <h1>Complete your payment</h1>
        <p>Review your booking and select a payment method.</p>
      </div>

      <div className="digital-ticket">
        <h2>Booking summary</h2>

        <Ticket b={booking} />

        <div className="summary-total">
          <span>Total payable</span>

          <strong>
            ₹{Number.isFinite(amount) ? amount.toFixed(2) : '0.00'}
          </strong>
        </div>

        <h3>Select payment method</h3>

        <div className="payment-methods">
          {[
            ['UPI', 'UPI'],
            ['DEBIT_CARD', 'Debit Card'],
            ['CREDIT_CARD', 'Credit Card'],
            ['NET_BANKING', 'Net Banking'],
            ['WALLET', 'Wallet']
          ].map(([value, label]) => (
            <label className="payment-option" key={value}>
              <input
                type="radio"
                name="payment"
                value={value}
                checked={method === value}
                onChange={() => setMethod(value)}
                disabled={!!transactionId || busy}
              />

              <span>{label}</span>
            </label>
          ))}
        </div>

        {error && <p className="error">{error}</p>}

        {!transactionId ? (
          <button
            className="btn full-btn"
            onClick={createPayment}
            disabled={
              busy ||
              !Number.isFinite(amount) ||
              amount <= 0 ||
              !bookingId
            }
          >
            {busy ? 'Creating payment...' : 'Continue to payment'}
          </button>
        ) : (
          <>
            <p className="muted">
              Transaction ID: {transactionId}
            </p>

            <p className="discount-note">
              Demo mode: no real money will be charged.
            </p>

            <button
              className="btn full-btn"
              onClick={completePayment}
              disabled={busy}
            >
              {busy
                ? 'Processing...'
                : 'Simulate successful payment'}
            </button>
          </>
        )}

        <p className="secure-note">
          This is a simulated payment, not a real transaction.
        </p>
      </div>
    </div>
  )
}

// ======================================
// BOOKING CONFIRMATION + QR CODE
// ======================================

function Confirmation() {
  const { id } = useParams()

  const [booking, setBooking] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setBooking(null)
    setError('')

    api('/bookings/' + encodeURIComponent(id))
      .then(setBooking)
      .catch(e => setError(e.message))
  }, [id])

  if (!booking) {
    return (
      <p className="loading-message">
        {error || 'Loading your ticket...'}
      </p>
    )
  }

  const bookingId = getBookingId(booking) || id
  const qrValue = `CINEMA-BOOKING:${bookingId}`
  const confirmed = booking.status === 'CONFIRMED'

  return (
    <div className="confirmation-page">
      <div className="success-heading">
        {confirmed && <div className="success-icon">✓</div>}

        <span className="eyebrow">
          {confirmed ? 'BOOKING COMPLETE' : 'BOOKING DETAILS'}
        </span>

        <h1>
          {confirmed
            ? 'Your ticket is confirmed!'
            : `Booking status: ${booking.status}`}
        </h1>

        {confirmed && <p>Your movie booking has been saved successfully.</p>}
      </div>

      <div className="digital-ticket">
        <div className="digital-ticket-top">
          <div>
            <span className="eyebrow">CINEMA RESERVE</span>
            <h2>Movie Ticket</h2>
          </div>

          <span className="status-pill">{booking.status}</span>
        </div>

        <Ticket b={booking} />

        {confirmed && (
          <div className="ticket-qr-section">
            <h3>Your Entry QR Code</h3>

            <div className="qr-container">
              <QRCodeSVG
                value={qrValue}
                size={190}
                level="H"
                includeMargin
              />
            </div>

            <p>Present this QR code at the cinema entrance.</p>

            <strong>{bookingId}</strong>
          </div>
        )}

        <div className="ticket-actions">
          <button className="btn" onClick={() => window.print()}>
            Print ticket
          </button>

          <Link className="btn secondary-btn" to="/history">
            My bookings
          </Link>
        </div>
      </div>
    </div>
  )
}
// ======================================
// BOOKING HISTORY
// ======================================

function History({ user }) {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function load() {
    setError('')
    setLoading(true)

    try {
      const data = await api(
        `/users/${encodeURIComponent(user.email)}/bookings`
      )

      setList(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [user.email])

  async function cancel(id) {
    if (!window.confirm(`Cancel booking ${id}?`)) return

    setError('')

    try {
      await api(
        `/bookings/${encodeURIComponent(id)}/cancel`,
        { method: 'PATCH' }
      )

      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="history-page">
      <div className="page-heading">
        <span className="eyebrow">YOUR ACTIVITY</span>
        <h1>Booking history</h1>
        <p>View and manage your movie reservations.</p>
      </div>

      <div className="history-user">
        <div className="user-avatar">
          {user.name.charAt(0).toUpperCase()}
        </div>

        <div>
          <strong>{user.name}</strong>
          <small>{user.email}</small>
        </div>

        <button className="btn refresh-btn" onClick={load}>
          Refresh
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {loading && <p className="muted">Loading bookings...</p>}

      {!loading && list?.length === 0 && (
        <div className="empty-state">
          <span>▣</span>
          <h2>No bookings yet</h2>
          <p>Your movie tickets will appear here.</p>
          <Link to="/" className="btn">Explore movies</Link>
        </div>
      )}

      {list?.map(b => {
        const bookingId = getBookingId(b)

        return (
          <section className="history-card" key={bookingId}>
            <Ticket b={b} />

            <div className="history-actions">
              {b.status === 'CONFIRMED' && (
                <button
                  className="btn cancel-btn"
                  onClick={() => cancel(bookingId)}
                >
                  Cancel booking
                </button>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

// ======================================
// MAIN APPLICATION
// ======================================

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cinemaUser')) || null
    } catch {
      return null
    }
  })

  function logout() {
    localStorage.removeItem('cinemaUser')
    sessionStorage.clear()
    setUser(null)
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <nav className="navbar">
          <Link to="/" className="brand">
            CINE<span>RESERVE</span>
          </Link>

          <div className="nav-links">
            <Link to="/">Movies</Link>

            {user ? (
              <>
                <Link to="/history">My bookings</Link>

                <span className="nav-user">{user.name}</span>

                <button className="nav-logout" onClick={logout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Login</Link>

                <Link to="/register" className="nav-register">
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Movies />} />

            <Route
              path="/login"
              element={<Login user={user} setUser={setUser} />}
            />

            <Route path="/register" element={<Register />} />

            <Route
              path="/movies/:id"
              element={
                <ProtectedRoute user={user}>
                  <Seats user={user} />
                </ProtectedRoute>
              }
            />

            <Route
              path="/payment/:id"
              element={
                <ProtectedRoute user={user}>
                  <Payment />
                </ProtectedRoute>
              }
            />

            <Route
              path="/booking/:id"
              element={
                <ProtectedRoute user={user}>
                  <Confirmation />
                </ProtectedRoute>
              }
            />

            <Route
              path="/history"
              element={
                <ProtectedRoute user={user}>
                  <History user={user} />
                </ProtectedRoute>
              }
            />

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </main>

        <footer className="footer">
          <strong>
            CINE<span>RESERVE</span>
          </strong>

          <p>Your movie. Your seat. Your experience.</p>
        </footer>
      </div>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')).render(<App />)
