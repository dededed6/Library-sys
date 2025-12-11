/**
 * 도서 대여 관리 시스템
 * LocalStorage 기반 데이터 관리
 */

// ===== 데이터 저장소 =====
class Storage {
    static get(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    }

    static set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    static init() {
        if (!this.get('members')) this.set('members', []);
        if (!this.get('books')) this.set('books', []);
        if (!this.get('rentals')) this.set('rentals', []);
        if (!this.get('currentUser')) this.set('currentUser', null);
        
        // 기본 관리자 계정 생성
        const members = this.get('members');
        if (!members.find(m => m.id === 'admin')) {
            members.push({
                id: 'admin',
                password: 'admin1234',
                name: '관리자',
                email: 'admin@library.com',
                phone: '010-0000-0000',
                isAdmin: true,
                createdAt: new Date().toISOString()
            });
            this.set('members', members);
        }

        // 샘플 도서 데이터
        const books = this.get('books');
        if (books.length === 0) {
            const sampleBooks = [
                { id: 'B001', title: '클린 코드', author: '로버트 C. 마틴', publisher: '인사이트', stock: 3, category: '프로그래밍' },
                { id: 'B002', title: '리팩터링', author: '마틴 파울러', publisher: '한빛미디어', stock: 2, category: '프로그래밍' },
                { id: 'B003', title: '소프트웨어 공학', author: '로저 프레스먼', publisher: '맥그로힐', stock: 5, category: '공학' },
                { id: 'B004', title: '객체지향의 사실과 오해', author: '조영호', publisher: '위키북스', stock: 4, category: '프로그래밍' },
                { id: 'B005', title: '데이터베이스 개론', author: '김연희', publisher: '한빛아카데미', stock: 3, category: '데이터베이스' }
            ];
            this.set('books', sampleBooks);
        }
    }
}

// ===== Member 클래스 (회원) =====
class Member {
    constructor(id, password, name, email, phone) {
        this.id = id;
        this.password = password;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.isAdmin = false;
        this.createdAt = new Date().toISOString();
    }

    // 회원가입
    static register(id, password, name, email, phone) {
        const members = Storage.get('members');
        
        // 중복 체크
        if (members.find(m => m.id === id)) {
            throw new Error('이미 존재하는 아이디입니다.');
        }
        if (members.find(m => m.email === email)) {
            throw new Error('이미 존재하는 이메일입니다.');
        }

        const newMember = new Member(id, password, name, email, phone);
        members.push(newMember);
        Storage.set('members', members);
        return newMember;
    }

    // 로그인
    static login(id, password) {
        const members = Storage.get('members');
        const member = members.find(m => m.id === id && m.password === password);
        
        if (!member) {
            throw new Error('아이디 또는 비밀번호가 일치하지 않습니다.');
        }

        Storage.set('currentUser', member);
        return member;
    }

    // 로그아웃
    static logout() {
        Storage.set('currentUser', null);
    }

    // 현재 로그인한 사용자
    static getCurrentUser() {
        return Storage.get('currentUser');
    }

    // 회원정보 수정
    static updateInfo(id, updates) {
        const members = Storage.get('members');
        const index = members.findIndex(m => m.id === id);
        
        if (index === -1) {
            throw new Error('회원을 찾을 수 없습니다.');
        }

        members[index] = { ...members[index], ...updates };
        Storage.set('members', members);

        // 현재 사용자 정보 업데이트
        const currentUser = Storage.get('currentUser');
        if (currentUser && currentUser.id === id) {
            Storage.set('currentUser', members[index]);
        }

        return members[index];
    }

    // 대여 내역 조회
    static getRentalHistory(memberId) {
        const rentals = Storage.get('rentals');
        return rentals.filter(r => r.memberId === memberId);
    }
}

// ===== Book 클래스 (도서) =====
class Book {
    constructor(id, title, author, publisher, stock, category) {
        this.id = id;
        this.title = title;
        this.author = author;
        this.publisher = publisher;
        this.stock = stock;
        this.category = category;
        this.createdAt = new Date().toISOString();
    }

    // 전체 도서 조회
    static getAll() {
        return Storage.get('books');
    }

    // 도서 검색 (제목, 저자)
    static search(keyword) {
        const books = Storage.get('books');
        const lowerKeyword = keyword.toLowerCase();
        return books.filter(b => 
            b.title.toLowerCase().includes(lowerKeyword) || 
            b.author.toLowerCase().includes(lowerKeyword)
        );
    }

    // 도서 ID로 조회
    static getById(id) {
        const books = Storage.get('books');
        return books.find(b => b.id === id);
    }

    // 재고 확인
    static checkStock(id) {
        const book = this.getById(id);
        return book ? book.stock > 0 : false;
    }

    // 재고 감소
    static decreaseStock(id) {
        const books = Storage.get('books');
        const index = books.findIndex(b => b.id === id);
        if (index !== -1 && books[index].stock > 0) {
            books[index].stock--;
            Storage.set('books', books);
            return true;
        }
        return false;
    }

    // 재고 증가
    static increaseStock(id) {
        const books = Storage.get('books');
        const index = books.findIndex(b => b.id === id);
        if (index !== -1) {
            books[index].stock++;
            Storage.set('books', books);
            return true;
        }
        return false;
    }
}

// ===== Rental 클래스 (대여) =====
class Rental {
    constructor(memberId, bookId) {
        this.id = 'R' + Date.now();
        this.memberId = memberId;
        this.bookId = bookId;
        this.rentalDate = new Date().toISOString();
        this.dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(); // 14일 후
        this.returnDate = null;
        this.overdueFee = 0;
        this.status = 'rented'; // rented, returned
    }

    // 대여 처리
    static rent(memberId, bookId) {
        // 1. 대여 권수 확인 (최대 3권)
        const rentals = Storage.get('rentals');
        const activeRentals = rentals.filter(r => r.memberId === memberId && r.status === 'rented');
        
        if (activeRentals.length >= 3) {
            throw new Error('최대 3권까지만 대여 가능합니다.');
        }

        // 2. 재고 확인
        if (!Book.checkStock(bookId)) {
            throw new Error('재고가 부족합니다.');
        }

        // 3. 대여 처리
        const rental = new Rental(memberId, bookId);
        rentals.push(rental);
        Storage.set('rentals', rentals);

        // 4. 재고 감소
        Book.decreaseStock(bookId);

        return rental;
    }

    // 반납 처리
    static return(rentalId) {
        const rentals = Storage.get('rentals');
        const index = rentals.findIndex(r => r.id === rentalId);

        if (index === -1) {
            throw new Error('대여 정보를 찾을 수 없습니다.');
        }

        if (rentals[index].status === 'returned') {
            throw new Error('이미 반납된 도서입니다.');
        }

        // 반납 처리
        rentals[index].returnDate = new Date().toISOString();
        rentals[index].status = 'returned';

        // 연체료 계산
        const dueDate = new Date(rentals[index].dueDate);
        const returnDate = new Date(rentals[index].returnDate);
        const overdueDays = Math.floor((returnDate - dueDate) / (1000 * 60 * 60 * 24));

        if (overdueDays > 0) {
            rentals[index].overdueFee = overdueDays * 100; // 1일당 100원
        }

        Storage.set('rentals', rentals);

        // 재고 증가
        Book.increaseStock(rentals[index].bookId);

        return rentals[index];
    }

    // 연체 확인
    static checkOverdue(rentalId) {
        const rentals = Storage.get('rentals');
        const rental = rentals.find(r => r.id === rentalId);

        if (!rental || rental.status === 'returned') {
            return false;
        }

        const dueDate = new Date(rental.dueDate);
        const today = new Date();
        return today > dueDate;
    }

    // 회원별 대여 내역
    static getByMember(memberId) {
        const rentals = Storage.get('rentals');
        return rentals.filter(r => r.memberId === memberId);
    }

    // 전체 대여 내역
    static getAll() {
        return Storage.get('rentals');
    }
}

// ===== Admin 클래스 (관리자) =====
class Admin {
    // 도서 등록
    static addBook(id, title, author, publisher, stock, category) {
        const books = Storage.get('books');
        
        if (books.find(b => b.id === id)) {
            throw new Error('이미 존재하는 도서 ID입니다.');
        }

        const newBook = new Book(id, title, author, publisher, parseInt(stock), category);
        books.push(newBook);
        Storage.set('books', books);
        return newBook;
    }

    // 도서 수정
    static updateBook(id, updates) {
        const books = Storage.get('books');
        const index = books.findIndex(b => b.id === id);

        if (index === -1) {
            throw new Error('도서를 찾을 수 없습니다.');
        }

        books[index] = { ...books[index], ...updates };
        Storage.set('books', books);
        return books[index];
    }

    // 도서 삭제
    static deleteBook(id) {
        const books = Storage.get('books');
        const index = books.findIndex(b => b.id === id);

        if (index === -1) {
            throw new Error('도서를 찾을 수 없습니다.');
        }

        books.splice(index, 1);
        Storage.set('books', books);
    }

    // 전체 회원 조회
    static getAllMembers() {
        return Storage.get('members').filter(m => !m.isAdmin);
    }

    // 회원 삭제
    static deleteMember(id) {
        const members = Storage.get('members');
        const index = members.findIndex(m => m.id === id);

        if (index === -1) {
            throw new Error('회원을 찾을 수 없습니다.');
        }

        members.splice(index, 1);
        Storage.set('members', members);
    }

    // 통계 조회
    static getStatistics() {
        const members = Storage.get('members').filter(m => !m.isAdmin);
        const books = Storage.get('books');
        const rentals = Storage.get('rentals');
        const activeRentals = rentals.filter(r => r.status === 'rented');

        return {
            totalMembers: members.length,
            totalBooks: books.length,
            totalStock: books.reduce((sum, b) => sum + b.stock, 0),
            activeRentals: activeRentals.length,
            returnedRentals: rentals.filter(r => r.status === 'returned').length,
            overdueRentals: activeRentals.filter(r => {
                const dueDate = new Date(r.dueDate);
                return new Date() > dueDate;
            }).length
        };
    }
}

// 초기화
Storage.init();
