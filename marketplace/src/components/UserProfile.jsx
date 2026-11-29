import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCurrentUser, updateUser } from './Redux/userSlice';
import './UserProfile.css';

const UserProfile = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Estados globales desde Redux
    const { token, currentUser, loading, error } = useSelector((state) => state.user);

    // Estados locales del formulario
    const [username, setUsername] = useState('');
    const [name, setName] = useState('');
    const [surname, setSurname] = useState('');
    const [email, setEmail] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');

    // Mensajes de feedback/validación
    const [validationError, setValidationError] = useState(null);
    const [message, setMessage] = useState(null);

    // Etapa de montaje: verificamos sesión y traemos el perfil si todavía no está en Redux
    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        if (!currentUser) {
            dispatch(fetchCurrentUser(token));
        }
    }, [token, currentUser, dispatch, navigate]);

    // Sincronizamos los inputs con los datos actuales del usuario en Redux
    useEffect(() => {
        if (currentUser) {
            setUsername(currentUser.username || '');
            setName(currentUser.name || '');
            setSurname(currentUser.surname || '');
            setEmail(currentUser.email || '');
        }
    }, [currentUser]);

    // Etapa de actualización: PATCH mediante Redux
    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        if (!currentUser) return;

        setValidationError(null);
        setMessage(null);

        const changes = {
            username: username.trim(),
            name: name.trim(),
            surname: surname.trim(),
            email: email.trim()
        };

        if (password.trim() !== '') {
            if (currentPassword.trim() === '') {
                setValidationError('Debés ingresar tu contraseña actual para cambiarla.');
                return;
            }
            if (password.length < 8) {
                setValidationError('La nueva contraseña debe tener al menos 8 caracteres.');
                return;
            }
            changes.currentPassword = currentPassword;
            changes.password = password;
        }

        const result = await dispatch(updateUser({ token, id: currentUser.id, changes }));

        if (updateUser.fulfilled.match(result)) {
            setCurrentPassword('');
            setPassword('');
            setMessage('Perfil actualizado correctamente.');
        }
    };

    const errorMessage = validationError || error;

    return (
        <section className="profile-wrapper">
            <div className="profile-container profile-container-narrow">
                <div className="profile-top-bar">
                    <h2 className="profile-main-title">Mi Perfil</h2>
                    <Link to="/profile/orders" className="profile-nav-btn">
                        Ver mis compras →
                    </Link>
                </div>

                {loading && !currentUser && <p className="profile-status-box">Cargando perfil...</p>}
                {!loading && error && !currentUser && <p className="profile-status-box">{error}</p>}

                {currentUser && (
                    <div className="profile-card">
                        <div className="profile-header">
                            <div className="profile-avatar">ゴ</div>
                            <div>
                                <h3 className="profile-username">@{currentUser.username}</h3>
                                <span className="profile-role-badge">{currentUser.role}</span>
                            </div>
                        </div>

                        <div className="profile-quick-links">
                            <Link to="/profile/orders" className="profile-seller-cta">
                                Ver historial de compras →
                            </Link>
                            {(currentUser.role === 'SELLER' || currentUser.role === 'ADMIN') && (
                                <Link to="/sell" className="profile-seller-cta">
                                    Ir a mi Panel de Vendedor →
                                </Link>
                            )}
                        </div>

                        <form className="profile-form" onSubmit={handleUpdateProfile}>
                            <label className="profile-label" htmlFor="prof-username">Usuario</label>
                            <input
                                id="prof-username"
                                type="text"
                                className="profile-input"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />

                            <div className="profile-row">
                                <div className="profile-field-group">
                                    <label className="profile-label" htmlFor="prof-name">Nombre</label>
                                    <input
                                        id="prof-name"
                                        type="text"
                                        className="profile-input"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="profile-field-group">
                                    <label className="profile-label" htmlFor="prof-surname">Apellido</label>
                                    <input
                                        id="prof-surname"
                                        type="text"
                                        className="profile-input"
                                        value={surname}
                                        onChange={(e) => setSurname(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <label className="profile-label" htmlFor="prof-email">Email</label>
                            <input
                                id="prof-email"
                                type="email"
                                className="profile-input"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />

                            <label className="profile-label" htmlFor="prof-curr-pass">
                                Contraseña actual (solo para cambiarla)
                            </label>
                            <input
                                id="prof-curr-pass"
                                type="password"
                                className="profile-input"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                            />

                            <label className="profile-label" htmlFor="prof-pass">
                                Nueva contraseña (opcional)
                            </label>
                            <input
                                id="prof-pass"
                                type="password"
                                className="profile-input"
                                placeholder="Dejar en blanco para mantener la actual"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />

                            {errorMessage && <p className="profile-status-box">{errorMessage}</p>}
                            {message && <p className="profile-success-box">{message}</p>}

                            <button type="submit" className="profile-btn" disabled={loading}>
                                {loading ? 'Guardando...' : 'Guardar cambios'}
                            </button>
                        </form>
                    </div>
                )}
            </div>
        </section>
    );
};

export default UserProfile;